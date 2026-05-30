from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional
from app.database import get_db

router = APIRouter(prefix="/api/stocks", tags=["Stocks"])

_LIST_QUERY = """
    SELECT
        s.symbol, s.name, s.sector, s.market_cap_category,
        p.close, p.change_pct, p.volume, p.vwap,
        p.week_52_high, p.week_52_low, p.trade_date,
        i.rsi_14, i.ema_20, i.ema_50, i.ema_200,
        i.supertrend_direction, i.macd_histogram,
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
    WHERE s.is_active = true
"""


@router.get("")
def list_stocks(
    q: Optional[str] = None,
    sector: Optional[str] = None,
    market_cap: Optional[str] = None,
    signal: Optional[str] = None,
    sort_by: str = "volume",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 50,
    db: Session = Depends(get_db),
):
    where = []
    params: dict = {}
    if q:
        where.append("(s.symbol ILIKE :q OR s.name ILIKE :q)")
        params["q"] = f"%{q}%"
    if sector:
        where.append("s.sector = :sector")
        params["sector"] = sector
    if market_cap:
        where.append("s.market_cap_category = :mc")
        params["mc"] = market_cap.upper()
    if signal:
        where.append("sw.signal = :signal")
        params["signal"] = signal.upper()

    extra = (" AND " + " AND ".join(where)) if where else ""

    allowed_sort = {
        "close": "p.close", "change_pct": "p.change_pct",
        "volume": "p.volume", "rsi_14": "i.rsi_14",
        "total_score": "sw.total_score", "delivery_pct": "d.delivery_pct",
        "symbol": "s.symbol",
    }
    order_col = allowed_sort.get(sort_by, "p.volume")
    order_dir = "ASC" if sort_dir.lower() == "asc" else "DESC"

    offset = (page - 1) * page_size
    try:
        count_row = db.execute(
            text(f"SELECT COUNT(*) FROM stocks s LEFT JOIN daily_prices p ON p.symbol = s.symbol AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices) LEFT JOIN swing_scores sw ON sw.symbol = s.symbol AND sw.score_date = (SELECT MAX(score_date) FROM swing_scores) WHERE s.is_active = true{extra}"),
            params,
        ).scalar()

        rows = db.execute(
            text(f"{_LIST_QUERY}{extra} ORDER BY {order_col} {order_dir} NULLS LAST LIMIT :lim OFFSET :off"),
            {**params, "lim": page_size, "off": offset},
        ).fetchall()

        return {
            "total": count_row or 0,
            "page": page,
            "page_size": page_size,
            "items": [dict(r._mapping) for r in rows],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}")
def get_stock(symbol: str, db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        row = db.execute(
            text(_LIST_QUERY + " AND s.symbol = :sym"),
            {"sym": symbol},
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Stock {symbol} not found")
        return dict(row._mapping)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}/prices")
def get_prices(symbol: str, days: int = Query(365, le=1825), db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        rows = db.execute(text("""
            SELECT trade_date, open, high, low, close, volume, vwap, change_pct
            FROM daily_prices
            WHERE symbol = :sym
            ORDER BY trade_date DESC
            LIMIT :days
        """), {"sym": symbol, "days": days}).fetchall()
        return [dict(r._mapping) for r in reversed(rows)]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}/indicators")
def get_indicators(symbol: str, db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        row = db.execute(text("""
            SELECT * FROM indicators WHERE symbol = :sym
            ORDER BY trade_date DESC LIMIT 1
        """), {"sym": symbol}).fetchone()
        return dict(row._mapping) if row else {}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}/delivery")
def get_delivery(symbol: str, days: int = Query(60, le=365), db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        rows = db.execute(text("""
            SELECT trade_date, delivery_qty, total_qty, delivery_pct
            FROM delivery_data WHERE symbol = :sym
            ORDER BY trade_date DESC LIMIT :days
        """), {"sym": symbol, "days": days}).fetchall()
        return [dict(r._mapping) for r in reversed(rows)]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}/fundamentals")
def get_fundamentals(symbol: str, db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        rows = db.execute(text("""
            SELECT * FROM fundamentals WHERE symbol = :sym
            ORDER BY fiscal_year DESC, quarter DESC LIMIT 20
        """), {"sym": symbol}).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
