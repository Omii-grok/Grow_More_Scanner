from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db
from app.services.nse_data import nse_service

router = APIRouter(prefix="/api/market", tags=["Market"])


@router.get("/indices")
def get_indices():
    """Live NSE index data — Nifty50, BankNifty, Sensex, India VIX."""
    return nse_service.get_indices()


@router.get("/stats")
def get_market_stats(db: Session = Depends(get_db)):
    """Market breadth statistics."""
    try:
        latest = db.execute(text("SELECT MAX(trade_date) FROM daily_prices")).scalar()
        if not latest:
            return {
                "total_stocks": 0, "above_50dma": 0, "above_200dma": 0,
                "week_52_highs": 0, "week_52_lows": 0, "delivery_breakouts": 0,
                "data_date": None,
            }
        row = db.execute(text("""
            SELECT
                COUNT(DISTINCT p.symbol) AS total_stocks,
                COUNT(CASE WHEN p.close > COALESCE(i.ema_50, 0) AND i.ema_50 IS NOT NULL THEN 1 END) AS above_50dma,
                COUNT(CASE WHEN p.close > COALESCE(i.ema_200, 0) AND i.ema_200 IS NOT NULL THEN 1 END) AS above_200dma,
                COUNT(CASE WHEN p.week_52_high IS NOT NULL AND p.close >= p.week_52_high * 0.99 THEN 1 END) AS week_52_highs,
                COUNT(CASE WHEN p.week_52_low IS NOT NULL AND p.close <= p.week_52_low * 1.02 THEN 1 END) AS week_52_lows,
                COUNT(CASE WHEN d.delivery_pct > 60 THEN 1 END) AS delivery_breakouts
            FROM daily_prices p
            LEFT JOIN indicators i ON i.symbol = p.symbol AND i.trade_date = p.trade_date
            LEFT JOIN delivery_data d ON d.symbol = p.symbol AND d.trade_date = p.trade_date
            WHERE p.trade_date = :dt
        """), {"dt": latest}).fetchone()
        result = dict(row._mapping) if row else {}
        result["data_date"] = str(latest)
        return result
    except Exception as e:
        return {"error": str(e), "total_stocks": 0, "above_50dma": 0,
                "above_200dma": 0, "week_52_highs": 0, "week_52_lows": 0, "delivery_breakouts": 0}


@router.get("/breadth")
def get_breadth(db: Session = Depends(get_db)):
    """Advance / Decline ratio for today."""
    try:
        row = db.execute(text("""
            SELECT
                COUNT(CASE WHEN change_pct > 0 THEN 1 END) AS advances,
                COUNT(CASE WHEN change_pct < 0 THEN 1 END) AS declines,
                COUNT(CASE WHEN change_pct = 0 THEN 1 END) AS unchanged
            FROM daily_prices
            WHERE trade_date = (SELECT MAX(trade_date) FROM daily_prices)
        """)).fetchone()
        return dict(row._mapping) if row else {"advances": 0, "declines": 0, "unchanged": 0}
    except Exception as e:
        return {"advances": 0, "declines": 0, "unchanged": 0, "error": str(e)}
