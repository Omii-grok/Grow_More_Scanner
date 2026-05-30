from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db

router = APIRouter(prefix="/api/institutional", tags=["Institutional"])


@router.get("/bulk-deals")
def get_bulk_deals(days: int = Query(30, le=365), db: Session = Depends(get_db)):
    try:
        rows = db.execute(text("""
            SELECT bd.*, s.name as company_name, s.sector
            FROM bulk_deals bd
            LEFT JOIN stocks s ON s.symbol = bd.symbol
            WHERE bd.deal_date >= CURRENT_DATE - :days * INTERVAL '1 day'
            ORDER BY bd.deal_date DESC, bd.quantity DESC
            LIMIT 500
        """), {"days": days}).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/block-deals")
def get_block_deals(days: int = Query(30, le=365), db: Session = Depends(get_db)):
    try:
        rows = db.execute(text("""
            SELECT bd.*, s.name as company_name, s.sector
            FROM block_deals bd
            LEFT JOIN stocks s ON s.symbol = bd.symbol
            WHERE bd.deal_date >= CURRENT_DATE - :days * INTERVAL '1 day'
            ORDER BY bd.deal_date DESC, bd.quantity DESC
            LIMIT 500
        """), {"days": days}).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/shareholding/{symbol}")
def get_shareholding(symbol: str, db: Session = Depends(get_db)):
    symbol = symbol.upper()
    try:
        rows = db.execute(text("""
            SELECT * FROM shareholding WHERE symbol = :sym
            ORDER BY quarter DESC LIMIT 12
        """), {"sym": symbol}).fetchall()
        return [dict(r._mapping) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
