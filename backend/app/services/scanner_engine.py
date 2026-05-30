from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
import logging

logger = logging.getLogger(__name__)

PRESET_SCANNERS = [
    {
        "id": "delivery_breakout", "name": "Delivery Breakout",
        "description": "High delivery % with volume surge — institutional buying signal",
        "color": "#10b981", "icon": "TrendingUp",
    },
    {
        "id": "strong_uptrend", "name": "EMA Golden Alignment",
        "description": "Close > EMA20 > EMA50 > EMA200 with RSI > 50",
        "color": "#f59e0b", "icon": "Zap",
    },
    {
        "id": "rsi_momentum", "name": "RSI Momentum Zone",
        "description": "RSI between 60–80 — strong but not overbought",
        "color": "#8b5cf6", "icon": "Activity",
    },
    {
        "id": "near_52w_high", "name": "Near 52-Week High",
        "description": "Within 3% of 52W high with volume confirmation",
        "color": "#06b6d4", "icon": "ArrowUpRight",
    },
    {
        "id": "volume_surge", "name": "Volume Surge",
        "description": "Volume > 2x 20-day average with positive close",
        "color": "#ef4444", "icon": "BarChart2",
    },
    {
        "id": "supertrend_buy", "name": "Supertrend Buy",
        "description": "Supertrend indicator shows UP direction",
        "color": "#84cc16", "icon": "ArrowUp",
    },
    {
        "id": "macd_bullish", "name": "MACD Bullish Crossover",
        "description": "MACD line above signal — momentum turning positive",
        "color": "#f97316", "icon": "TrendingUp",
    },
    {
        "id": "oversold_bounce", "name": "Oversold Bounce",
        "description": "RSI < 35 with green candle — reversal watch",
        "color": "#ec4899", "icon": "RefreshCw",
    },
    {
        "id": "institutional_buying", "name": "Institutional Buying",
        "description": "Delivery > 60% — smart money accumulation",
        "color": "#6366f1", "icon": "Building2",
    },
    {
        "id": "bollinger_squeeze", "name": "Bollinger Band Squeeze",
        "description": "Price near upper band with RSI > 55",
        "color": "#14b8a6", "icon": "Maximize2",
    },
]


class ScannerCondition(BaseModel):
    indicator: str
    operator: str
    value: float
    period: Optional[int] = None


class ScanRequest(BaseModel):
    conditions: List[ScannerCondition]
    name: Optional[str] = "Custom Scan"


_BASE_QUERY = """
    SELECT
        s.symbol, s.name, s.sector, s.market_cap_category,
        p.close, p.change_pct, p.volume, p.vwap,
        p.week_52_high, p.week_52_low, p.trade_date,
        i.rsi_14, i.ema_20, i.ema_50, i.ema_200,
        i.macd, i.macd_signal, i.macd_histogram,
        i.supertrend_direction, i.atr_14, i.adx,
        i.bb_upper, i.bb_lower,
        d.delivery_pct,
        sw.total_score, sw.signal, sw.entry_price,
        sw.stop_loss, sw.target_1, sw.risk_reward
    FROM stocks s
    JOIN daily_prices p ON p.symbol = s.symbol
        AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
    LEFT JOIN indicators i ON i.symbol = s.symbol
        AND i.trade_date = (SELECT MAX(trade_date) FROM indicators)
    LEFT JOIN delivery_data d ON d.symbol = s.symbol
        AND d.trade_date = (SELECT MAX(trade_date) FROM delivery_data)
    LEFT JOIN swing_scores sw ON sw.symbol = s.symbol
        AND sw.score_date = (SELECT MAX(score_date) FROM swing_scores)
    WHERE s.is_active = true
"""


class ScannerEngine:
    def run_scan(self, conditions: List[ScannerCondition], db: Session) -> List[dict]:
        where = []
        params = {}
        col_map = {
            "close": "p.close", "ema_20": "i.ema_20", "ema_50": "i.ema_50",
            "ema_200": "i.ema_200", "rsi_14": "i.rsi_14", "macd": "i.macd",
            "volume": "p.volume", "delivery_pct": "d.delivery_pct",
            "change_pct": "p.change_pct", "atr_14": "i.atr_14",
        }
        op_map = {
            "above": ">", "below": "<",
            "greater_than": ">", "less_than": "<",
        }
        for idx, cond in enumerate(conditions):
            col = col_map.get(cond.indicator)
            if not col:
                continue
            if cond.operator == "above_ema20":
                where.append("p.close > i.ema_20")
            elif cond.operator == "above_signal":
                where.append("i.macd > i.macd_signal")
            elif cond.operator in op_map:
                pname = f"v{idx}"
                where.append(f"{col} {op_map[cond.operator]} :{pname}")
                params[pname] = cond.value

        extra = (" AND " + " AND ".join(where)) if where else ""
        sql = _BASE_QUERY + extra + " ORDER BY sw.total_score DESC NULLS LAST, p.volume DESC LIMIT 200"
        try:
            rows = db.execute(text(sql), params).fetchall()
            return [dict(r._mapping) for r in rows]
        except Exception as e:
            logger.error(f"Scanner query error: {e}")
            return []

    def get_presets(self) -> List[dict]:
        return PRESET_SCANNERS

    def run_preset(self, preset_id: str, db: Session) -> List[dict]:
        queries = {
            "delivery_breakout": _BASE_QUERY + """
                AND d.delivery_pct > 50
                AND p.close > COALESCE(i.ema_20, 0)
                ORDER BY d.delivery_pct DESC NULLS LAST LIMIT 100
            """,
            "strong_uptrend": _BASE_QUERY + """
                AND p.close > COALESCE(i.ema_20, p.close + 1)
                AND i.ema_20 > COALESCE(i.ema_50, 0)
                AND i.ema_50 > COALESCE(i.ema_200, 0)
                AND i.rsi_14 > 50
                ORDER BY sw.total_score DESC NULLS LAST LIMIT 100
            """,
            "rsi_momentum": _BASE_QUERY + """
                AND i.rsi_14 BETWEEN 60 AND 80
                AND p.close > COALESCE(i.ema_50, 0)
                ORDER BY i.rsi_14 DESC NULLS LAST LIMIT 100
            """,
            "near_52w_high": _BASE_QUERY + """
                AND p.week_52_high IS NOT NULL
                AND p.close >= p.week_52_high * 0.97
                ORDER BY p.change_pct DESC NULLS LAST LIMIT 100
            """,
            "volume_surge": _BASE_QUERY + """
                AND p.volume > COALESCE(i.volume_sma_20, 0) * 2
                AND p.change_pct > 0
                ORDER BY p.volume DESC NULLS LAST LIMIT 100
            """,
            "supertrend_buy": _BASE_QUERY + """
                AND i.supertrend_direction = 'UP'
                ORDER BY sw.total_score DESC NULLS LAST LIMIT 100
            """,
            "macd_bullish": _BASE_QUERY + """
                AND i.macd > i.macd_signal
                AND i.macd_histogram > 0
                ORDER BY i.macd_histogram DESC NULLS LAST LIMIT 100
            """,
            "oversold_bounce": _BASE_QUERY + """
                AND i.rsi_14 < 35
                AND p.change_pct > 0
                ORDER BY i.rsi_14 ASC NULLS LAST LIMIT 100
            """,
            "institutional_buying": _BASE_QUERY + """
                AND d.delivery_pct > 60
                ORDER BY d.delivery_pct DESC NULLS LAST LIMIT 100
            """,
            "bollinger_squeeze": _BASE_QUERY + """
                AND p.close >= i.bb_upper * 0.99
                AND i.rsi_14 > 55
                ORDER BY sw.total_score DESC NULLS LAST LIMIT 100
            """,
        }
        sql = queries.get(preset_id)
        if not sql:
            return []
        try:
            rows = db.execute(text(sql)).fetchall()
            return [dict(r._mapping) for r in rows]
        except Exception as e:
            logger.error(f"Preset scan error ({preset_id}): {e}")
            return []


scanner_engine = ScannerEngine()
