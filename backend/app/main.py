from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.config import settings
from app.database import engine, Base
from app.routers import market, stocks, scanner, swing, institutional, sectors, ai_research

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ──────────────────────────────────────────────
    logger.info("GrowMore Alpha API starting up...")
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables verified ✅")
    except Exception as e:
        logger.warning(f"DB table check warning: {e}")

    try:
        from app.scheduler.etl_pipeline import setup_scheduler
        app.state.scheduler = setup_scheduler()
    except Exception as e:
        logger.warning(f"Scheduler init warning: {e}")

    yield

    # ── Shutdown ─────────────────────────────────────────────
    if hasattr(app.state, "scheduler"):
        try:
            app.state.scheduler.shutdown(wait=False)
        except Exception:
            pass
    logger.info("GrowMore Alpha API shut down")


app = FastAPI(
    title="GrowMore Alpha API",
    description=(
        "Institutional-grade NSE Stock Analytics Platform. "
        "Covers market data, technical analysis, swing trading, AI research, "
        "scanner engine, sector analysis, and institutional activity tracking."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Tighten in production to your Vercel domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────
app.include_router(market.router)
app.include_router(stocks.router)
app.include_router(scanner.router)
app.include_router(swing.router)
app.include_router(institutional.router)
app.include_router(sectors.router)
app.include_router(ai_research.router)


@app.get("/", tags=["Info"])
def root():
    return {
        "name": "GrowMore Alpha API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
        "endpoints": {
            "market": "/api/market/indices | /api/market/stats | /api/market/breadth",
            "stocks": "/api/stocks | /api/stocks/{symbol}",
            "scanner": "/api/scanner/presets | /api/scanner/run | /api/scanner/result/{id}",
            "swing": "/api/swing/today | /api/swing/{symbol}",
            "sectors": "/api/sectors | /api/sectors/heatmap | /api/sectors/{name}",
            "research": "/api/research/{symbol}",
            "institutional": "/api/institutional/bulk-deals | /api/institutional/block-deals",
        },
    }


@app.get("/health", tags=["Info"])
def health():
    return {"status": "healthy", "service": "growmore-alpha-api"}


# ── Manual ETL trigger (dev/testing) ─────────────────────────
@app.post("/api/admin/run-etl", tags=["Admin"])
def trigger_etl():
    """Manually trigger the daily ETL pipeline (for testing)."""
    try:
        from app.scheduler.etl_pipeline import run_daily_etl
        import threading
        t = threading.Thread(target=run_daily_etl, daemon=True)
        t.start()
        return {"status": "ETL pipeline started in background"}
    except Exception as e:
        return {"status": "error", "detail": str(e)}
