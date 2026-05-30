from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime, timezone, timedelta
from app.database import get_db
from app.services.ai_engine import ai_engine

router = APIRouter(prefix="/api/research", tags=["AI Research"])


def _get_stock_data(symbol: str, db: Session) -> dict:
    row = db.execute(text("""
        SELECT
            s.symbol, s.name, s.sector,
            p.close, p.change_pct, p.week_52_high, p.week_52_low,
            i.rsi_14, i.ema_20, i.ema_50, i.ema_200,
            i.macd, i.macd_histogram, i.supertrend_direction, i.atr_14,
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
        WHERE s.symbol = :sym
    """), {"sym": symbol}).fetchone()
    return dict(row._mapping) if row else {}


@router.get("/{symbol}")
def get_research(symbol: str, db: Session = Depends(get_db)):
    """Return cached AI research or generate fresh."""
    symbol = symbol.upper()
    try:
        cached = db.execute(text(
            "SELECT * FROM ai_research WHERE symbol = :sym"
        ), {"sym": symbol}).fetchone()

        if cached:
            row = dict(cached._mapping)
            # Use cache if < 24 hours old
            gen_at = row.get("generated_at")
            if gen_at:
                age = datetime.now(timezone.utc) - gen_at.replace(tzinfo=timezone.utc)
                if age < timedelta(hours=24):
                    return row

        stock_data = _get_stock_data(symbol, db)
        if not stock_data:
            raise HTTPException(status_code=404, detail=f"Stock {symbol} not found")

        report = ai_engine.generate_research(symbol, stock_data)

        db.execute(text("""
            INSERT INTO ai_research
                (symbol, generated_at, business_analysis, financial_analysis,
                 technical_analysis, risk_analysis, bull_case, bear_case,
                 institutional_analysis, verdict, confidence_score)
            VALUES
                (:symbol, NOW(), :business_analysis, :financial_analysis,
                 :technical_analysis, :risk_analysis, :bull_case, :bear_case,
                 :institutional_analysis, :verdict, :confidence_score)
            ON CONFLICT (symbol) DO UPDATE SET
                generated_at = NOW(),
                business_analysis = EXCLUDED.business_analysis,
                financial_analysis = EXCLUDED.financial_analysis,
                technical_analysis = EXCLUDED.technical_analysis,
                risk_analysis = EXCLUDED.risk_analysis,
                bull_case = EXCLUDED.bull_case,
                bear_case = EXCLUDED.bear_case,
                institutional_analysis = EXCLUDED.institutional_analysis,
                verdict = EXCLUDED.verdict,
                confidence_score = EXCLUDED.confidence_score
        """), {"symbol": symbol, **report})
        db.commit()
        return {"symbol": symbol, **report}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{symbol}/refresh")
def refresh_research(symbol: str, db: Session = Depends(get_db)):
    """Force-regenerate AI research report."""
    symbol = symbol.upper()
    stock_data = _get_stock_data(symbol, db)
    if not stock_data:
        raise HTTPException(status_code=404, detail=f"Stock {symbol} not found")
    try:
        report = ai_engine.generate_research(symbol, stock_data)
        db.execute(text("""
            INSERT INTO ai_research
                (symbol, generated_at, business_analysis, financial_analysis,
                 technical_analysis, risk_analysis, bull_case, bear_case,
                 institutional_analysis, verdict, confidence_score)
            VALUES
                (:symbol, NOW(), :business_analysis, :financial_analysis,
                 :technical_analysis, :risk_analysis, :bull_case, :bear_case,
                 :institutional_analysis, :verdict, :confidence_score)
            ON CONFLICT (symbol) DO UPDATE SET
                generated_at = NOW(),
                business_analysis = EXCLUDED.business_analysis,
                financial_analysis = EXCLUDED.financial_analysis,
                technical_analysis = EXCLUDED.technical_analysis,
                risk_analysis = EXCLUDED.risk_analysis,
                bull_case = EXCLUDED.bull_case,
                bear_case = EXCLUDED.bear_case,
                institutional_analysis = EXCLUDED.institutional_analysis,
                verdict = EXCLUDED.verdict,
                confidence_score = EXCLUDED.confidence_score
        """), {"symbol": symbol, **report})
        db.commit()
        return {"symbol": symbol, "refreshed": True, **report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
