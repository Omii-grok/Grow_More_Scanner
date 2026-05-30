import requests
import pandas as pd
from datetime import date, timedelta
from io import BytesIO, StringIO
import zipfile
import time
import logging
from typing import Optional

logger = logging.getLogger(__name__)

NSE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://www.nseindia.com/",
    "Connection": "keep-alive",
}

MOCK_INDICES = [
    {"name": "NIFTY 50", "last": 24500.0, "change": 120.5, "change_pct": 0.49,
     "open": 24380.0, "high": 24550.0, "low": 24320.0, "prev_close": 24379.5},
    {"name": "NIFTY BANK", "last": 52800.0, "change": -200.0, "change_pct": -0.38,
     "open": 53000.0, "high": 53100.0, "low": 52700.0, "prev_close": 53000.0},
    {"name": "INDIA VIX", "last": 13.5, "change": 0.3, "change_pct": 2.27,
     "open": 13.2, "high": 13.8, "low": 13.1, "prev_close": 13.2},
    {"name": "NIFTY IT", "last": 38200.0, "change": 350.0, "change_pct": 0.93,
     "open": 37850.0, "high": 38300.0, "low": 37800.0, "prev_close": 37850.0},
]


class NSEDataService:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update(NSE_HEADERS)
        self._init_session()

    def _init_session(self):
        """Warm up NSE session to get cookies."""
        try:
            self.session.get("https://www.nseindia.com", timeout=15)
            time.sleep(0.5)
        except Exception as e:
            logger.warning(f"NSE session init warning: {e}")

    def _date_str(self, d: date) -> str:
        return d.strftime("%d%m%Y")

    def download_bhavcopy(self, trade_date: date) -> Optional[pd.DataFrame]:
        """Download equity bhavcopy (OHLCV) for a given date."""
        date_str = self._date_str(trade_date)
        urls = [
            f"https://nsearchives.nseindia.com/products/content/sec_bhavdata_full_{date_str}.csv",
            f"https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_{date_str}_F_0000.csv.zip",
        ]
        for url in urls:
            try:
                resp = self.session.get(url, timeout=30)
                if resp.status_code == 200:
                    if url.endswith(".zip"):
                        with zipfile.ZipFile(BytesIO(resp.content)) as z:
                            df = pd.read_csv(z.open(z.namelist()[0]))
                    else:
                        df = pd.read_csv(StringIO(resp.text))
                    df.columns = [c.strip() for c in df.columns]
                    if "SERIES" in df.columns:
                        df = df[df["SERIES"].str.strip() == "EQ"]
                    logger.info(f"Bhavcopy downloaded for {trade_date}: {len(df)} rows")
                    return df
                time.sleep(0.5)
            except Exception as e:
                logger.warning(f"Bhavcopy URL failed ({url}): {e}")
        logger.error(f"All bhavcopy URLs failed for {trade_date}")
        return None

    def download_delivery_data(self, trade_date: date) -> Optional[pd.DataFrame]:
        """Download MTO delivery data for a given date."""
        date_str = self._date_str(trade_date)
        url = f"https://nsearchives.nseindia.com/archives/equities/mto/MTO_{date_str}.DAT"
        try:
            resp = self.session.get(url, timeout=30)
            if resp.status_code == 200:
                records = []
                for line in resp.text.strip().split("\n"):
                    if not line.startswith("2"):
                        continue
                    parts = [p.strip() for p in line.split(",")]
                    if len(parts) < 7:
                        continue
                    try:
                        records.append({
                            "SYMBOL": parts[2],
                            "SERIES": parts[3],
                            "QTY_TRADED": int(parts[4]),
                            "DELIVERABLE_QTY": int(parts[5]),
                            "PERCENT_DELI_QTY_TO_TRADED_QTY": float(parts[6]),
                        })
                    except (ValueError, IndexError):
                        continue
                df = pd.DataFrame(records)
                if not df.empty and "SERIES" in df.columns:
                    df = df[df["SERIES"] == "EQ"]
                logger.info(f"Delivery data downloaded for {trade_date}: {len(df)} rows")
                return df
        except Exception as e:
            logger.warning(f"Delivery data failed: {e}")
        return None

    def download_bulk_deals(self, trade_date: date) -> pd.DataFrame:
        """Fetch bulk deals from NSE API."""
        try:
            resp = self.session.get("https://www.nseindia.com/api/bulk-deals", timeout=20)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("data"):
                    return pd.DataFrame(data["data"])
        except Exception as e:
            logger.warning(f"Bulk deals failed: {e}")
        return pd.DataFrame()

    def download_block_deals(self, trade_date: date) -> pd.DataFrame:
        """Fetch block deals from NSE API."""
        try:
            resp = self.session.get("https://www.nseindia.com/api/block-deals", timeout=20)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("data"):
                    return pd.DataFrame(data["data"])
        except Exception as e:
            logger.warning(f"Block deals failed: {e}")
        return pd.DataFrame()

    def get_indices(self) -> list:
        """Fetch live NSE index data. Returns mock data if NSE is unreachable."""
        try:
            resp = self.session.get("https://www.nseindia.com/api/allIndices", timeout=15)
            if resp.status_code == 200:
                target = {"NIFTY 50", "NIFTY BANK", "INDIA VIX", "NIFTY IT", "NIFTY MIDCAP 100"}
                results = []
                for idx in resp.json().get("data", []):
                    if idx.get("index") in target:
                        results.append({
                            "name": idx.get("index"),
                            "last": idx.get("last"),
                            "change": idx.get("variation"),
                            "change_pct": idx.get("percentChange"),
                            "open": idx.get("open"),
                            "high": idx.get("high"),
                            "low": idx.get("low"),
                            "prev_close": idx.get("previousClose"),
                        })
                if results:
                    return results
        except Exception as e:
            logger.warning(f"Indices fetch failed: {e}")
        return MOCK_INDICES

    def get_last_trading_day(self) -> date:
        """Return the most recent trading weekday."""
        d = date.today()
        while d.weekday() >= 5:
            d -= timedelta(days=1)
        return d


nse_service = NSEDataService()
