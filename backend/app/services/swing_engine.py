import logging
from datetime import date
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text

logger = logging.getLogger(__name__)


def _f(val, default=0.0) -> float:
    """Safely convert to float."""
    try:
        return float(val) if val is not None else default
    except (TypeError, ValueError):
        return default


class SwingEngine:
    def score_stock(self, symbol: str, data: dict) -> dict:
        """
        Score a stock 0–100 across 5 factors (20 pts each).
        Returns full score breakdown + trade levels.
        """
        close = _f(data.get("close"))
        ema_20 = _f(data.get("ema_20"))
        ema_50 = _f(data.get("ema_50"))
        ema_200 = _f(data.get("ema_200"))
        rsi = _f(data.get("rsi_14"), 50)
        macd_hist = _f(data.get("macd_histogram"))
        volume = _f(data.get("volume"))
        vol_sma = _f(data.get("volume_sma_20"))
        delivery_pct = _f(data.get("delivery_pct"))
        atr = _f(data.get("atr_14"))

        # 1. Trend Score (0–20): EMA alignment
        trend = 0
        if ema_20 and close > ema_20:
            trend += 4
        if ema_50 and close > ema_50:
            trend += 4
        if ema_200 and close > ema_200:
            trend += 4
        if ema_20 and ema_50 and ema_20 > ema_50:
            trend += 4
        if ema_50 and ema_200 and ema_50 > ema_200:
            trend += 4

        # 2. Volume Score (0–20): Volume vs average
        if vol_sma and vol_sma > 0:
            ratio = volume / vol_sma
            vol_score = min(20.0, ratio * 10)
        else:
            vol_score = 5.0

        # 3. Delivery Score (0–20): Delivery % / 5
        delivery_score = min(20.0, delivery_pct / 5) if delivery_pct else 5.0

        # 4. Momentum Score (0–20): RSI + MACD histogram
        if rsi > 60 and rsi < 80:
            momentum = 14
        elif rsi > 50:
            momentum = 10
        elif rsi > 40:
            momentum = 6
        else:
            momentum = 2
        if macd_hist > 0:
            momentum = min(20, momentum + 6)

        # 5. Relative Strength Score (0–20): placeholder neutral
        rs_score = 10.0

        total = round(trend + vol_score + delivery_score + momentum + rs_score, 2)

        # Trade levels
        if atr and atr > 0:
            sl = round(close - 1.5 * atr, 2)
            t1 = round(close + 2.0 * atr, 2)
            t2 = round(close + 3.0 * atr, 2)
        else:
            sl = round(close * 0.95, 2)
            t1 = round(close * 1.08, 2)
            t2 = round(close * 1.15, 2)

        rr = round((t1 - close) / (close - sl), 2) if close > sl else 0.0

        if total >= 75:
            signal = "STRONG BUY"
        elif total >= 60:
            signal = "BUY"
        elif total >= 45:
            signal = "WATCHLIST"
        else:
            signal = "AVOID"

        return {
            "symbol": symbol,
            "total_score": total,
            "trend_score": round(trend, 2),
            "volume_score": round(vol_score, 2),
            "delivery_score": round(delivery_score, 2),
            "momentum_score": round(momentum, 2),
            "rs_score": round(rs_score, 2),
            "entry_price": round(close, 2),
            "stop_loss": sl,
            "target_1": t1,
            "target_2": t2,
            "risk_reward": rr,
            "signal": signal,
        }

    def generate_daily_watchlist(self, db: Session) -> List[dict]:
        """Score all stocks and return top 100 with signal >= WATCHLIST."""
        try:
            rows = db.execute(text("""
                SELECT
                    s.symbol, s.name, s.sector,
                    p.close, p.change_pct, p.volume,
                    i.rsi_14, i.ema_20, i.ema_50, i.ema_200,
                    i.macd_histogram, i.atr_14, i.volume_sma_20,
                    d.delivery_pct
                FROM stocks s
                JOIN daily_prices p ON p.symbol = s.symbol
                    AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
                LEFT JOIN indicators i ON i.symbol = s.symbol
                    AND i.trade_date = (SELECT MAX(trade_date) FROM indicators)
                LEFT JOIN delivery_data d ON d.symbol = s.symbol
                    AND d.trade_date = (SELECT MAX(trade_date) FROM delivery_data)
                WHERE s.is_active = true AND p.close > 0
            """)).fetchall()
        except Exception as e:
            logger.error(f"Watchlist query failed: {e}")
            return []

        scored = []
        today = date.today()
        for row in rows:
            data = dict(row._mapping)
            result = self.score_stock(data["symbol"], data)
            if result["signal"] != "AVOID":
                result.update({
                    "name": data.get("name"),
                    "sector": data.get("sector"),
                    "close": data.get("close"),
                    "change_pct": data.get("change_pct"),
                    "score_date": today,
                })
                scored.append(result)
                # Persist score
                try:
                    db.execute(text("""
                        INSERT INTO swing_scores
                            (symbol, score_date, total_score, trend_score, volume_score,
                             delivery_score, momentum_score, rs_score, entry_price,
                             stop_loss, target_1, target_2, risk_reward, signal)
                        VALUES
                            (:symbol, :score_date, :total_score, :trend_score, :volume_score,
                             :delivery_score, :momentum_score, :rs_score, :entry_price,
                             :stop_loss, :target_1, :target_2, :risk_reward, :signal)
                        ON CONFLICT (symbol, score_date) DO UPDATE SET
                            total_score = EXCLUDED.total_score,
                            trend_score = EXCLUDED.trend_score,
                            volume_score = EXCLUDED.volume_score,
                            delivery_score = EXCLUDED.delivery_score,
                            momentum_score = EXCLUDED.momentum_score,
                            entry_price = EXCLUDED.entry_price,
                            stop_loss = EXCLUDED.stop_loss,
                            target_1 = EXCLUDED.target_1,
                            target_2 = EXCLUDED.target_2,
                            risk_reward = EXCLUDED.risk_reward,
                            signal = EXCLUDED.signal
                    """), {**result, "score_date": today})
                except Exception as e:
                    logger.debug(f"Swing score upsert failed for {data['symbol']}: {e}")

        db.commit()
        return sorted(scored, key=lambda x: x["total_score"], reverse=True)[:100]


swing_engine = SwingEngine()
