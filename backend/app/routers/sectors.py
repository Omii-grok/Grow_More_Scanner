from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db

router = APIRouter(prefix="/api/sectors", tags=["Sectors"])


@router.get("")
def get_sectors(db: Session = Depends(get_db)):
    """All sectors ranked by today's average change %."""
    try:
        rows = db.execute(text("""
            SELECT
                s.sector,
                COUNT(DISTINCT s.symbol) AS stock_count,
                ROUND(AVG(p.change_pct)::numeric, 2) AS avg_change_pct,
                ROUND(AVG(i.rsi_14)::numeric, 1) AS avg_rsi,
                ROUND(AVG(sw.total_score)::numeric, 1) AS avg_score,
                MAX(CASE WHEN rn.rn = 1 THEN s.symbol END) AS top_symbol,
                MAX(CASE WHEN rn.rn = 1 THEN s.name END) AS top_name
            FROM stocks s
            LEFT JOIN daily_prices p ON p.symbol = s.symbol
                AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
            LEFT JOIN indicators i ON i.symbol = s.symbol
                AND i.trade_date = (SELECT MAX(trade_date) FROM indicators)
            LEFT JOIN swing_scores sw ON sw.symbol = s.symbol
                AND sw.score_date = (SELECT MAX(score_date) FROM swing_scores)
            LEFT JOIN (
                SELECT symbol, sector,
                    ROW_NUMBER() OVER (PARTITION BY sector ORDER BY change_pct DESC NULLS LAST) AS rn
                FROM stocks ss
                LEFT JOIN daily_prices pp ON pp.symbol = ss.symbol
                    AND pp.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
            ) rn ON rn.symbol = s.symbol AND rn.sector = s.sector
            WHERE s.is_active = true AND s.sector IS NOT NULL
            GROUP BY s.sector
            ORDER BY avg_change_pct DESC NULLS LAST
        """)).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/heatmap")
def get_heatmap(db: Session = Depends(get_db)):
    """Sector heatmap data — change % and stock count per sector."""
    try:
        rows = db.execute(text("""
            SELECT
                s.sector,
                COUNT(DISTINCT s.symbol) AS stock_count,
                ROUND(AVG(p.change_pct)::numeric, 2) AS change_pct
            FROM stocks s
            LEFT JOIN daily_prices p ON p.symbol = s.symbol
                AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
            WHERE s.is_active = true AND s.sector IS NOT NULL
            GROUP BY s.sector
            ORDER BY change_pct DESC NULLS LAST
        """)).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{sector_name}")
def get_sector_stocks(sector_name: str, db: Session = Depends(get_db)):
    """All stocks in a given sector with latest scores."""
    try:
        rows = db.execute(text("""
            SELECT
                s.symbol, s.name, s.sector,
                p.close, p.change_pct, p.volume,
                i.rsi_14, i.ema_20, i.supertrend_direction,
                d.delivery_pct,
                sw.total_score, sw.signal
            FROM stocks s
            LEFT JOIN daily_prices p ON p.symbol = s.symbol
                AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
            LEFT JOIN indicators i ON i.symbol = s.symbol
                AND i.trade_date = (SELECT MAX(trade_date) FROM indicators)
            LEFT JOIN delivery_data d ON d.symbol = s.symbol
                AND d.trade_date = (SELECT MAX(trade_date) FROM delivery_data)
            LEFT JOIN swing_scores sw ON sw.symbol = s.symbol
                AND sw.score_date = (SELECT MAX(score_date) FROM swing_scores)
            WHERE s.is_active = true AND s.sector ILIKE :sector
            ORDER BY sw.total_score DESC NULLS LAST, p.volume DESC NULLS LAST
        """), {"sector": f"%{sector_name}%"}).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
