import pandas as pd
import numpy as np
import logging
from typing import Optional
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import text

logger = logging.getLogger(__name__)


class IndicatorService:
    """Calculates technical indicators using the `ta` library."""

    def calculate_supertrend(
        self, df: pd.DataFrame, period: int = 10, multiplier: float = 3.0
    ):
        """Manually compute Supertrend. Returns (supertrend_series, direction_series)."""
        high = df["high"].astype(float)
        low = df["low"].astype(float)
        close = df["close"].astype(float)

        # True Range
        tr1 = high - low
        tr2 = (high - close.shift(1)).abs()
        tr3 = (low - close.shift(1)).abs()
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        atr = tr.ewm(span=period, adjust=False).mean()

        hl2 = (high + low) / 2
        upper_band = hl2 + multiplier * atr
        lower_band = hl2 - multiplier * atr

        supertrend = pd.Series(index=df.index, dtype=float)
        direction = pd.Series(index=df.index, dtype=str)

        for i in range(1, len(df)):
            # Lower band
            if lower_band.iloc[i] > lower_band.iloc[i - 1] or close.iloc[i - 1] < lower_band.iloc[i - 1]:
                lower_band.iloc[i] = lower_band.iloc[i]
            else:
                lower_band.iloc[i] = lower_band.iloc[i - 1]
            # Upper band
            if upper_band.iloc[i] < upper_band.iloc[i - 1] or close.iloc[i - 1] > upper_band.iloc[i - 1]:
                upper_band.iloc[i] = upper_band.iloc[i]
            else:
                upper_band.iloc[i] = upper_band.iloc[i - 1]

            if i == 1:
                supertrend.iloc[i] = upper_band.iloc[i]
                direction.iloc[i] = "DOWN"
            elif supertrend.iloc[i - 1] == upper_band.iloc[i - 1]:
                if close.iloc[i] <= upper_band.iloc[i]:
                    supertrend.iloc[i] = upper_band.iloc[i]
                    direction.iloc[i] = "DOWN"
                else:
                    supertrend.iloc[i] = lower_band.iloc[i]
                    direction.iloc[i] = "UP"
            else:
                if close.iloc[i] >= lower_band.iloc[i]:
                    supertrend.iloc[i] = lower_band.iloc[i]
                    direction.iloc[i] = "UP"
                else:
                    supertrend.iloc[i] = upper_band.iloc[i]
                    direction.iloc[i] = "DOWN"

        return supertrend, direction

    def calculate_all(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Given a DataFrame with columns [date, open, high, low, close, volume],
        calculates all technical indicators and returns augmented DataFrame.
        """
        try:
            import ta
        except ImportError:
            logger.error("ta library not installed. Run: pip install ta")
            return df

        if len(df) < 20:
            logger.warning("Not enough data for indicators (need 20+ rows)")
            return df

        df = df.copy().sort_values("date").reset_index(drop=True)
        close = df["close"].astype(float)
        high = df["high"].astype(float)
        low = df["low"].astype(float)
        volume = df["volume"].astype(float)

        # EMAs
        df["ema_20"] = ta.trend.EMAIndicator(close, window=20).ema_indicator()
        df["ema_50"] = ta.trend.EMAIndicator(close, window=50).ema_indicator()
        df["ema_200"] = ta.trend.EMAIndicator(close, window=200).ema_indicator()
        df["sma_20"] = close.rolling(20).mean()
        df["sma_50"] = close.rolling(50).mean()

        # RSI
        df["rsi_14"] = ta.momentum.RSIIndicator(close, window=14).rsi()

        # MACD
        macd_ind = ta.trend.MACD(close, window_fast=12, window_slow=26, window_sign=9)
        df["macd"] = macd_ind.macd()
        df["macd_signal"] = macd_ind.macd_signal()
        df["macd_histogram"] = macd_ind.macd_diff()

        # Bollinger Bands
        bb = ta.volatility.BollingerBands(close, window=20, window_dev=2)
        df["bb_upper"] = bb.bollinger_hband()
        df["bb_middle"] = bb.bollinger_mavg()
        df["bb_lower"] = bb.bollinger_lband()

        # ATR
        df["atr_14"] = ta.volatility.AverageTrueRange(high, low, close, window=14).average_true_range()

        # ADX
        df["adx"] = ta.trend.ADXIndicator(high, low, close, window=14).adx()

        # Volume SMA
        df["volume_sma_20"] = volume.rolling(20).mean().astype("Int64")

        # Supertrend
        try:
            st, st_dir = self.calculate_supertrend(df)
            df["supertrend"] = st
            df["supertrend_direction"] = st_dir
        except Exception as e:
            logger.warning(f"Supertrend calculation failed: {e}")
            df["supertrend"] = None
            df["supertrend_direction"] = None

        # Relative Strength vs Nifty placeholder (set 100 as neutral)
        df["relative_strength"] = 100.0

        return df

    def save_indicators_for_symbol(self, symbol: str, db: Session) -> bool:
        """Load OHLCV for symbol from DB, calculate indicators, upsert back."""
        try:
            rows = db.execute(
                text(
                    "SELECT trade_date as date, open, high, low, close, volume "
                    "FROM daily_prices WHERE symbol = :s ORDER BY trade_date ASC"
                ),
                {"s": symbol},
            ).fetchall()

            if not rows or len(rows) < 20:
                return False

            df = pd.DataFrame([dict(r._mapping) for r in rows])
            df = self.calculate_all(df)
            latest = df.iloc[-1]

            db.execute(
                text("""
                    INSERT INTO indicators (symbol, trade_date, ema_20, ema_50, ema_200,
                        sma_20, sma_50, rsi_14, macd, macd_signal, macd_histogram,
                        bb_upper, bb_middle, bb_lower, atr_14, supertrend,
                        supertrend_direction, adx, volume_sma_20, relative_strength)
                    VALUES (:symbol, :trade_date, :ema_20, :ema_50, :ema_200,
                        :sma_20, :sma_50, :rsi_14, :macd, :macd_signal, :macd_histogram,
                        :bb_upper, :bb_middle, :bb_lower, :atr_14, :supertrend,
                        :supertrend_direction, :adx, :volume_sma_20, :relative_strength)
                    ON CONFLICT (symbol, trade_date) DO UPDATE SET
                        ema_20 = EXCLUDED.ema_20, ema_50 = EXCLUDED.ema_50,
                        ema_200 = EXCLUDED.ema_200, rsi_14 = EXCLUDED.rsi_14,
                        macd = EXCLUDED.macd, macd_signal = EXCLUDED.macd_signal,
                        macd_histogram = EXCLUDED.macd_histogram,
                        bb_upper = EXCLUDED.bb_upper, bb_lower = EXCLUDED.bb_lower,
                        atr_14 = EXCLUDED.atr_14, supertrend = EXCLUDED.supertrend,
                        supertrend_direction = EXCLUDED.supertrend_direction,
                        adx = EXCLUDED.adx, volume_sma_20 = EXCLUDED.volume_sma_20
                """),
                {
                    "symbol": symbol,
                    "trade_date": latest["date"],
                    "ema_20": _safe(latest, "ema_20"),
                    "ema_50": _safe(latest, "ema_50"),
                    "ema_200": _safe(latest, "ema_200"),
                    "sma_20": _safe(latest, "sma_20"),
                    "sma_50": _safe(latest, "sma_50"),
                    "rsi_14": _safe(latest, "rsi_14"),
                    "macd": _safe(latest, "macd"),
                    "macd_signal": _safe(latest, "macd_signal"),
                    "macd_histogram": _safe(latest, "macd_histogram"),
                    "bb_upper": _safe(latest, "bb_upper"),
                    "bb_middle": _safe(latest, "bb_middle"),
                    "bb_lower": _safe(latest, "bb_lower"),
                    "atr_14": _safe(latest, "atr_14"),
                    "supertrend": _safe(latest, "supertrend"),
                    "supertrend_direction": latest.get("supertrend_direction"),
                    "adx": _safe(latest, "adx"),
                    "volume_sma_20": int(latest["volume_sma_20"]) if pd.notna(latest.get("volume_sma_20")) else None,
                    "relative_strength": 100.0,
                },
            )
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Indicator save failed for {symbol}: {e}")
            db.rollback()
            return False


def _safe(row, col):
    """Return float or None for a pandas row value."""
    val = row.get(col)
    if val is None or (isinstance(val, float) and np.isnan(val)):
        return None
    return round(float(val), 4)


indicator_service = IndicatorService()
