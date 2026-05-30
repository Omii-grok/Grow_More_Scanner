from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db
from app.services.swing_engine import swing_engine

router = APIRouter(prefix="/api/swing", tags=["Swing Trading"])


@router.get("/today")
def get_today_watchlist(db: Session = Depends(get_db)):
    """Today's swing trading watchlist — scored 0–100."""
    try:
        rows = db.execute(text("""
            SELECT sw.symbol, sw.total_score, sw.trend_score, sw.volume_score,
                   sw.delivery_score, sw.momentum_score, sw.rs_score,
                   sw.entry_price, sw.stop_loss, sw.target_1, sw.target_2,
                   sw.risk_reward, sw.signal, sw.score_date,
                   s.name, s.sector,
                   p.close, p.change_pct, p.volume,
                   d.delivery_pct, i.rsi_14
            FROM swing_scores sw
            JOIN stocks s ON s.symbol = sw.symbol
            LEFT JOIN daily_prices p ON p.symbol = sw.symbol
                AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
            LEFT JOIN delivery_data d ON d.symbol = sw.symbol
                AND d.trade_date = (SELECT MAX(trade_date) FROM delivery_data)
            LEFT JOIN indicators i ON i.symbol = sw.symbol
                AND i.trade_date = (SELECT MAX(trade_date) FROM indicators)
            WHERE sw.score_date = (SELECT MAX(score_date) FROM swing_scores)
              AND sw.total_score >= 45
            ORDER BY sw.total_score DESC
            LIMIT 100
        """)).fetchall()

        if rows:
            return [dict(r._mapping) for r in rows]

        # If no scores in DB yet, generate on-the-fly
        return swing_engine.generate_daily_watchlist(db)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}")
def get_swing_score(symbol: str, db: Session = Depends(get_db)):
    """Swing score breakdown for a specific stock."""
    symbol = symbol.upper()
    try:
        row = db.execute(text("""
            SELECT * FROM swing_scores WHERE symbol = :sym
            ORDER BY score_date DESC LIMIT 1
        """), {"sym": symbol}).fetchone()

        if row:
            return dict(row._mapping)

        # Generate live score
        data_row = db.execute(text("""
            SELECT p.close, p.change_pct, p.volume,
                   i.rsi_14, i.ema_20, i.ema_50, i.ema_200,
                   i.macd_histogram, i.atr_14, i.volume_sma_20,
                   d.delivery_pct
            FROM daily_prices p
            LEFT JOIN indicators i ON i.symbol = p.symbol
                AND i.trade_date = p.trade_date
            LEFT JOIN delivery_data d ON d.symbol = p.symbol
                AND d.trade_date = p.trade_date
            WHERE p.symbol = :sym
            ORDER BY p.trade_date DESC LIMIT 1
        """), {"sym": symbol}).fetchone()

        if not data_row:
            raise HTTPException(status_code=404, detail=f"No data for {symbol}")

        return swing_engine.score_stock(symbol, dict(data_row._mapping))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
