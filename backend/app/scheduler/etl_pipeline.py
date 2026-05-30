import logging
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import text
import pandas as pd

from app.database import SessionLocal
from app.services.nse_data import nse_service
from app.services.indicators import indicator_service
from app.services.swing_engine import swing_engine

logger = logging.getLogger(__name__)


def upsert_prices(df: pd.DataFrame, trade_date: date, db: Session):
    col_map = {
        "SYMBOL": "symbol", "OPEN": "open", "HIGH": "high", "LOW": "low",
        "CLOSE": "close", "PREV_CLOSE": "prev_close", "TOTTRDQTY": "volume",
        "TOTTRDVAL": "value", "TOTALTRADES": "trades", "VWAP": "vwap",
        # New NSE format
        "Symbol": "symbol", "Open": "open", "High": "high", "Low": "low",
        "Close": "close", "PrevClose": "prev_close",
        "TotalTradedQuantity": "volume", "TotalTradedValue": "value",
        "TotalTrades": "trades",
    }
    df = df.rename(columns={k: v for k, v in col_map.items() if k in df.columns})
    required = ["symbol", "open", "high", "low", "close"]
    if not all(c in df.columns for c in required):
        logger.warning(f"Missing required columns. Available: {list(df.columns)}")
        return 0

    count = 0
    for _, row in df.iterrows():
        try:
            sym = str(row.get("symbol", "")).strip()
            if not sym or len(sym) > 20:
                continue
            close = float(row.get("close") or 0)
            prev_close = float(row.get("prev_close") or 0)
            change = close - prev_close
            chg_pct = round((change / prev_close * 100), 4) if prev_close else 0.0
            db.execute(text("""
                INSERT INTO daily_prices
                    (symbol, trade_date, open, high, low, close, prev_close,
                     change, change_pct, volume, value, trades, vwap)
                VALUES
                    (:symbol, :trade_date, :open, :high, :low, :close, :prev_close,
                     :change, :change_pct, :volume, :value, :trades, :vwap)
                ON CONFLICT (symbol, trade_date) DO UPDATE SET
                    open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
                    close = EXCLUDED.close, prev_close = EXCLUDED.prev_close,
                    change = EXCLUDED.change, change_pct = EXCLUDED.change_pct,
                    volume = EXCLUDED.volume, value = EXCLUDED.value,
                    trades = EXCLUDED.trades, vwap = EXCLUDED.vwap
            """), {
                "symbol": sym, "trade_date": trade_date,
                "open": float(row.get("open") or 0),
                "high": float(row.get("high") or 0),
                "low": float(row.get("low") or 0),
                "close": close, "prev_close": prev_close,
                "change": round(change, 2), "change_pct": chg_pct,
                "volume": int(float(row.get("volume") or 0)),
                "value": float(row.get("value") or 0),
                "trades": int(float(row.get("trades") or 0)) if row.get("trades") else None,
                "vwap": float(row.get("vwap") or 0) if row.get("vwap") else None,
            })
            count += 1
        except Exception as e:
            logger.debug(f"Price row error ({row.get('symbol', '?')}): {e}")
    db.commit()
    return count


def upsert_delivery(df: pd.DataFrame, trade_date: date, db: Session):
    count = 0
    for _, row in df.iterrows():
        try:
            sym = str(row.get("SYMBOL", "")).strip()
            if not sym:
                continue
            db.execute(text("""
                INSERT INTO delivery_data (symbol, trade_date, delivery_qty, total_qty, delivery_pct)
                VALUES (:symbol, :trade_date, :dq, :tq, :dp)
                ON CONFLICT (symbol, trade_date) DO UPDATE SET
                    delivery_qty = EXCLUDED.delivery_qty,
                    total_qty = EXCLUDED.total_qty,
                    delivery_pct = EXCLUDED.delivery_pct
            """), {
                "symbol": sym, "trade_date": trade_date,
                "dq": int(float(row.get("DELIVERABLE_QTY") or 0)),
                "tq": int(float(row.get("QTY_TRADED") or 0)),
                "dp": float(row.get("PERCENT_DELI_QTY_TO_TRADED_QTY") or 0),
            })
            count += 1
        except Exception as e:
            logger.debug(f"Delivery row error: {e}")
    db.commit()
    return count


def run_daily_etl():
    """Main ETL orchestrator — runs after market close."""
    logger.info("=" * 60)
    logger.info("GrowMore Alpha — Daily ETL Pipeline Started")
    logger.info("=" * 60)
    db = SessionLocal()
    try:
        trade_date = nse_service.get_last_trading_day()
        logger.info(f"Processing date: {trade_date}")

        # Step 1: Bhavcopy
        bhav = nse_service.download_bhavcopy(trade_date)
        if bhav is not None:
            n = upsert_prices(bhav, trade_date, db)
            logger.info(f"[1/5] Bhavcopy: {n} rows saved")
        else:
            logger.warning("[1/5] Bhavcopy download failed")

        # Step 2: Delivery
        deliv = nse_service.download_delivery_data(trade_date)
        if deliv is not None:
            n = upsert_delivery(deliv, trade_date, db)
            logger.info(f"[2/5] Delivery: {n} rows saved")
        else:
            logger.warning("[2/5] Delivery data download failed")

        # Step 3: Bulk/Block Deals
        bulk = nse_service.download_bulk_deals(trade_date)
        if not bulk.empty:
            logger.info(f"[3/5] Bulk deals: {len(bulk)} rows")

        block = nse_service.download_block_deals(trade_date)
        if not block.empty:
            logger.info(f"[3/5] Block deals: {len(block)} rows")

        # Step 4: Technical Indicators
        symbols = db.execute(
            text("SELECT symbol FROM stocks WHERE is_active = true")
        ).scalars().all()
        logger.info(f"[4/5] Calculating indicators for {len(symbols)} stocks...")
        ok = fail = 0
        for sym in symbols:
            if indicator_service.save_indicators_for_symbol(sym, db):
                ok += 1
            else:
                fail += 1
        logger.info(f"[4/5] Indicators: {ok} ok, {fail} skipped")

        # Step 5: Swing Scores
        logger.info("[5/5] Generating swing watchlist...")
        watchlist = swing_engine.generate_daily_watchlist(db)
        logger.info(f"[5/5] Swing scores: {len(watchlist)} stocks scored")

        logger.info("Daily ETL pipeline completed successfully ✅")
    except Exception as e:
        logger.error(f"ETL pipeline error: {e}")
        raise
    finally:
        db.close()


def setup_scheduler():
    """Start APScheduler for daily ETL at 4:00 PM IST."""
    from apscheduler.schedulers.background import BackgroundScheduler
    from apscheduler.triggers.cron import CronTrigger
    import pytz

    scheduler = BackgroundScheduler(timezone=pytz.utc)
    # 4:00 PM IST = 10:30 UTC
    scheduler.add_job(
        run_daily_etl,
        CronTrigger(hour=10, minute=30, day_of_week="mon-fri", timezone=pytz.utc),
        id="daily_etl",
        replace_existing=True,
        misfire_grace_time=3600,
    )
    scheduler.start()
    logger.info("Scheduler started — ETL will run at 4:00 PM IST on weekdays")
    return scheduler
