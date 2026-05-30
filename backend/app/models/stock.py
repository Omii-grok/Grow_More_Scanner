import uuid
from sqlalchemy import (
    Column, String, Numeric, BigInteger, Integer, Boolean,
    Date, Text, ForeignKey, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy import TIMESTAMP
from app.database import Base


class Stock(Base):
    __tablename__ = "stocks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    sector = Column(String(100), index=True)
    industry = Column(String(100))
    isin = Column(String(20), unique=True)
    series = Column(String(10), default="EQ")
    market_cap_category = Column(String(20))
    face_value = Column(Numeric(10, 2))
    listing_date = Column(Date)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), server_default=func.now(), onupdate=func.now())


class DailyPrice(Base):
    __tablename__ = "daily_prices"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    stock_id = Column(UUID(as_uuid=True), ForeignKey("stocks.id", ondelete="SET NULL"), nullable=True)
    symbol = Column(String(20), nullable=False, index=True)
    trade_date = Column(Date, nullable=False, index=True)
    open = Column(Numeric(12, 2))
    high = Column(Numeric(12, 2))
    low = Column(Numeric(12, 2))
    close = Column(Numeric(12, 2))
    prev_close = Column(Numeric(12, 2))
    change = Column(Numeric(12, 2))
    change_pct = Column(Numeric(8, 4))
    volume = Column(BigInteger)
    value = Column(Numeric(20, 2))
    trades = Column(Integer)
    vwap = Column(Numeric(12, 2))
    week_52_high = Column(Numeric(12, 2))
    week_52_low = Column(Numeric(12, 2))

    __table_args__ = (UniqueConstraint("symbol", "trade_date", name="uq_prices_symbol_date"),)


class DeliveryData(Base):
    __tablename__ = "delivery_data"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), nullable=False, index=True)
    trade_date = Column(Date, nullable=False)
    delivery_qty = Column(BigInteger)
    total_qty = Column(BigInteger)
    delivery_pct = Column(Numeric(8, 4))

    __table_args__ = (UniqueConstraint("symbol", "trade_date", name="uq_delivery_symbol_date"),)


class Indicator(Base):
    __tablename__ = "indicators"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), nullable=False, index=True)
    trade_date = Column(Date, nullable=False, index=True)
    ema_20 = Column(Numeric(12, 2))
    ema_50 = Column(Numeric(12, 2))
    ema_200 = Column(Numeric(12, 2))
    sma_20 = Column(Numeric(12, 2))
    sma_50 = Column(Numeric(12, 2))
    rsi_14 = Column(Numeric(8, 4))
    macd = Column(Numeric(12, 4))
    macd_signal = Column(Numeric(12, 4))
    macd_histogram = Column(Numeric(12, 4))
    bb_upper = Column(Numeric(12, 2))
    bb_middle = Column(Numeric(12, 2))
    bb_lower = Column(Numeric(12, 2))
    atr_14 = Column(Numeric(12, 4))
    supertrend = Column(Numeric(12, 2))
    supertrend_direction = Column(String(5))  # UP / DOWN
    adx = Column(Numeric(8, 4))
    volume_sma_20 = Column(BigInteger)
    relative_strength = Column(Numeric(8, 4))

    __table_args__ = (UniqueConstraint("symbol", "trade_date", name="uq_indicators_symbol_date"),)


class SwingScore(Base):
    __tablename__ = "swing_scores"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), nullable=False, index=True)
    score_date = Column(Date, nullable=False, index=True)
    total_score = Column(Numeric(5, 2))
    trend_score = Column(Numeric(5, 2))
    volume_score = Column(Numeric(5, 2))
    delivery_score = Column(Numeric(5, 2))
    momentum_score = Column(Numeric(5, 2))
    rs_score = Column(Numeric(5, 2))
    entry_price = Column(Numeric(12, 2))
    stop_loss = Column(Numeric(12, 2))
    target_1 = Column(Numeric(12, 2))
    target_2 = Column(Numeric(12, 2))
    risk_reward = Column(Numeric(8, 4))
    signal = Column(String(30))

    __table_args__ = (UniqueConstraint("symbol", "score_date", name="uq_swing_symbol_date"),)


class BulkDeal(Base):
    __tablename__ = "bulk_deals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    deal_date = Column(Date, nullable=False, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    client_name = Column(String(255))
    deal_type = Column(String(10))
    quantity = Column(BigInteger)
    price = Column(Numeric(12, 2))
    exchange = Column(String(10), default="NSE")
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())


class BlockDeal(Base):
    __tablename__ = "block_deals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    deal_date = Column(Date, nullable=False, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    client_name = Column(String(255))
    deal_type = Column(String(10))
    quantity = Column(BigInteger)
    price = Column(Numeric(12, 2))
    exchange = Column(String(10), default="NSE")
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())


class Shareholding(Base):
    __tablename__ = "shareholding"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), nullable=False, index=True)
    quarter = Column(String(10), nullable=False)
    promoter_pct = Column(Numeric(8, 4))
    fii_pct = Column(Numeric(8, 4))
    dii_pct = Column(Numeric(8, 4))
    public_pct = Column(Numeric(8, 4))
    promoter_pledge_pct = Column(Numeric(8, 4))

    __table_args__ = (UniqueConstraint("symbol", "quarter", name="uq_shareholding_symbol_quarter"),)


class AIResearch(Base):
    __tablename__ = "ai_research"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String(20), unique=True, nullable=False, index=True)
    generated_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    business_analysis = Column(Text)
    financial_analysis = Column(Text)
    technical_analysis = Column(Text)
    risk_analysis = Column(Text)
    bull_case = Column(Text)
    bear_case = Column(Text)
    institutional_analysis = Column(Text)
    verdict = Column(String(20))
    confidence_score = Column(Numeric(5, 2))
