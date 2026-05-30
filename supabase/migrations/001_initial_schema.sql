-- ============================================================
-- GrowMore Alpha — Complete Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for text search

-- ============================
-- STOCKS MASTER TABLE
-- ============================
CREATE TABLE IF NOT EXISTS stocks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    sector VARCHAR(100),
    industry VARCHAR(100),
    isin VARCHAR(20) UNIQUE,
    series VARCHAR(10) DEFAULT 'EQ',
    market_cap_category VARCHAR(20), -- 'LARGE', 'MID', 'SMALL'
    face_value NUMERIC(10,2),
    listing_date DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_stocks_symbol ON stocks(symbol);
CREATE INDEX IF NOT EXISTS idx_stocks_sector ON stocks(sector);
CREATE INDEX IF NOT EXISTS idx_stocks_name_trgm ON stocks USING gin(name gin_trgm_ops);

-- ============================
-- DAILY PRICE DATA (Bhavcopy)
-- ============================
CREATE TABLE IF NOT EXISTS daily_prices (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    stock_id UUID REFERENCES stocks(id) ON DELETE SET NULL,
    symbol VARCHAR(20) NOT NULL,
    trade_date DATE NOT NULL,
    open NUMERIC(12,2),
    high NUMERIC(12,2),
    low NUMERIC(12,2),
    close NUMERIC(12,2),
    prev_close NUMERIC(12,2),
    change NUMERIC(12,2),
    change_pct NUMERIC(8,4),
    volume BIGINT,
    value NUMERIC(20,2),
    trades INTEGER,
    vwap NUMERIC(12,2),
    week_52_high NUMERIC(12,2),
    week_52_low NUMERIC(12,2),
    UNIQUE(symbol, trade_date)
);
CREATE INDEX IF NOT EXISTS idx_prices_symbol_date ON daily_prices(symbol, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_prices_date ON daily_prices(trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_prices_symbol ON daily_prices(symbol);

-- ============================
-- DELIVERY DATA
-- ============================
CREATE TABLE IF NOT EXISTS delivery_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    trade_date DATE NOT NULL,
    delivery_qty BIGINT,
    total_qty BIGINT,
    delivery_pct NUMERIC(8,4),
    UNIQUE(symbol, trade_date)
);
CREATE INDEX IF NOT EXISTS idx_delivery_symbol_date ON delivery_data(symbol, trade_date DESC);

-- ============================
-- TECHNICAL INDICATORS
-- ============================
CREATE TABLE IF NOT EXISTS indicators (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    trade_date DATE NOT NULL,
    ema_20 NUMERIC(12,2),
    ema_50 NUMERIC(12,2),
    ema_200 NUMERIC(12,2),
    sma_20 NUMERIC(12,2),
    sma_50 NUMERIC(12,2),
    rsi_14 NUMERIC(8,4),
    macd NUMERIC(12,4),
    macd_signal NUMERIC(12,4),
    macd_histogram NUMERIC(12,4),
    bb_upper NUMERIC(12,2),
    bb_middle NUMERIC(12,2),
    bb_lower NUMERIC(12,2),
    atr_14 NUMERIC(12,4),
    supertrend NUMERIC(12,2),
    supertrend_direction VARCHAR(5),  -- 'UP' or 'DOWN'
    adx NUMERIC(8,4),
    volume_sma_20 BIGINT,
    relative_strength NUMERIC(8,4),
    UNIQUE(symbol, trade_date)
);
CREATE INDEX IF NOT EXISTS idx_indicators_symbol_date ON indicators(symbol, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_indicators_date ON indicators(trade_date DESC);

-- ============================
-- SWING TRADE SCORES
-- ============================
CREATE TABLE IF NOT EXISTS swing_scores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    score_date DATE NOT NULL,
    total_score NUMERIC(5,2),
    trend_score NUMERIC(5,2),
    volume_score NUMERIC(5,2),
    delivery_score NUMERIC(5,2),
    momentum_score NUMERIC(5,2),
    rs_score NUMERIC(5,2),
    entry_price NUMERIC(12,2),
    stop_loss NUMERIC(12,2),
    target_1 NUMERIC(12,2),
    target_2 NUMERIC(12,2),
    risk_reward NUMERIC(8,4),
    signal VARCHAR(30),
    UNIQUE(symbol, score_date)
);
CREATE INDEX IF NOT EXISTS idx_swing_date_score ON swing_scores(score_date DESC, total_score DESC);
CREATE INDEX IF NOT EXISTS idx_swing_symbol ON swing_scores(symbol);

-- ============================
-- BULK DEALS
-- ============================
CREATE TABLE IF NOT EXISTS bulk_deals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    deal_date DATE NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    client_name VARCHAR(255),
    deal_type VARCHAR(10),
    quantity BIGINT,
    price NUMERIC(12,2),
    exchange VARCHAR(10) DEFAULT 'NSE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bulk_deals_date ON bulk_deals(deal_date DESC);
CREATE INDEX IF NOT EXISTS idx_bulk_deals_symbol ON bulk_deals(symbol);

-- ============================
-- BLOCK DEALS
-- ============================
CREATE TABLE IF NOT EXISTS block_deals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    deal_date DATE NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    client_name VARCHAR(255),
    deal_type VARCHAR(10),
    quantity BIGINT,
    price NUMERIC(12,2),
    exchange VARCHAR(10) DEFAULT 'NSE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_block_deals_date ON block_deals(deal_date DESC);
CREATE INDEX IF NOT EXISTS idx_block_deals_symbol ON block_deals(symbol);

-- ============================
-- SHAREHOLDING PATTERN
-- ============================
CREATE TABLE IF NOT EXISTS shareholding (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    quarter VARCHAR(10) NOT NULL,
    promoter_pct NUMERIC(8,4),
    fii_pct NUMERIC(8,4),
    dii_pct NUMERIC(8,4),
    public_pct NUMERIC(8,4),
    promoter_pledge_pct NUMERIC(8,4),
    UNIQUE(symbol, quarter)
);
CREATE INDEX IF NOT EXISTS idx_shareholding_symbol ON shareholding(symbol);

-- ============================
-- FUNDAMENTALS
-- ============================
CREATE TABLE IF NOT EXISTS fundamentals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL,
    fiscal_year VARCHAR(10),
    quarter VARCHAR(10),
    revenue NUMERIC(20,2),
    net_profit NUMERIC(20,2),
    ebitda NUMERIC(20,2),
    eps NUMERIC(10,4),
    pe_ratio NUMERIC(10,4),
    pb_ratio NUMERIC(10,4),
    roe NUMERIC(10,4),
    roce NUMERIC(10,4),
    debt_equity NUMERIC(10,4),
    free_cash_flow NUMERIC(20,2),
    dividend_yield NUMERIC(8,4),
    market_cap NUMERIC(20,2),
    enterprise_value NUMERIC(20,2),
    UNIQUE(symbol, fiscal_year, quarter)
);
CREATE INDEX IF NOT EXISTS idx_fundamentals_symbol ON fundamentals(symbol);

-- ============================
-- AI RESEARCH CACHE
-- ============================
CREATE TABLE IF NOT EXISTS ai_research (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    symbol VARCHAR(20) NOT NULL UNIQUE,
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    business_analysis TEXT,
    financial_analysis TEXT,
    technical_analysis TEXT,
    risk_analysis TEXT,
    bull_case TEXT,
    bear_case TEXT,
    institutional_analysis TEXT,
    verdict VARCHAR(20),
    confidence_score NUMERIC(5,2)
);
CREATE INDEX IF NOT EXISTS idx_ai_research_symbol ON ai_research(symbol);

-- ============================
-- USERS (Synced with Supabase Auth)
-- ============================
CREATE TABLE IF NOT EXISTS users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    plan VARCHAR(20) DEFAULT 'FREE',
    telegram_chat_id VARCHAR(50),
    gmail_address VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================
-- WATCHLISTS
-- ============================
CREATE TABLE IF NOT EXISTS watchlists (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_watchlists_user ON watchlists(user_id);

CREATE TABLE IF NOT EXISTS watchlist_stocks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    watchlist_id UUID REFERENCES watchlists(id) ON DELETE CASCADE NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(watchlist_id, symbol)
);
CREATE INDEX IF NOT EXISTS idx_watchlist_stocks ON watchlist_stocks(watchlist_id);

-- ============================
-- PORTFOLIO
-- ============================
CREATE TABLE IF NOT EXISTS portfolio (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    buy_price NUMERIC(12,2) NOT NULL,
    quantity INTEGER NOT NULL,
    buy_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_user ON portfolio(user_id);

-- ============================
-- ALERTS
-- ============================
CREATE TABLE IF NOT EXISTS alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    alert_type VARCHAR(30) NOT NULL,
    condition VARCHAR(20),
    threshold NUMERIC(15,4),
    channel VARCHAR(20) DEFAULT 'TELEGRAM',
    is_active BOOLEAN DEFAULT true,
    triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts(is_active) WHERE is_active = true;

-- ============================
-- SAVED SCANNERS
-- ============================
CREATE TABLE IF NOT EXISTS saved_scanners (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL,
    conditions JSONB NOT NULL DEFAULT '[]',
    is_public BOOLEAN DEFAULT false,
    last_run TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_scanners_user ON saved_scanners(user_id);
CREATE INDEX IF NOT EXISTS idx_scanners_public ON saved_scanners(is_public) WHERE is_public = true;

-- ============================
-- ROW LEVEL SECURITY
-- ============================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_scanners ENABLE ROW LEVEL SECURITY;

-- Users can only see/edit their own data
CREATE POLICY "Users manage own profile" ON users FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users manage own watchlists" ON watchlists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own watchlist stocks" ON watchlist_stocks FOR ALL USING (
    EXISTS (SELECT 1 FROM watchlists WHERE watchlists.id = watchlist_stocks.watchlist_id AND watchlists.user_id = auth.uid())
);
CREATE POLICY "Users manage own portfolio" ON portfolio FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own alerts" ON alerts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own scanners" ON saved_scanners FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Public scanners readable by all" ON saved_scanners FOR SELECT USING (is_public = true OR auth.uid() = user_id);

-- Market data is public (read-only for anon)
ALTER TABLE stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE swing_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE block_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE shareholding ENABLE ROW LEVEL SECURITY;
ALTER TABLE fundamentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_research ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Market data public read" ON stocks FOR SELECT USING (true);
CREATE POLICY "Prices public read" ON daily_prices FOR SELECT USING (true);
CREATE POLICY "Delivery public read" ON delivery_data FOR SELECT USING (true);
CREATE POLICY "Indicators public read" ON indicators FOR SELECT USING (true);
CREATE POLICY "Swing scores public read" ON swing_scores FOR SELECT USING (true);
CREATE POLICY "Bulk deals public read" ON bulk_deals FOR SELECT USING (true);
CREATE POLICY "Block deals public read" ON block_deals FOR SELECT USING (true);
CREATE POLICY "Shareholding public read" ON shareholding FOR SELECT USING (true);
CREATE POLICY "Fundamentals public read" ON fundamentals FOR SELECT USING (true);
CREATE POLICY "AI research public read" ON ai_research FOR SELECT USING (true);

-- ============================
-- HELPER FUNCTIONS
-- ============================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_stocks_updated_at BEFORE UPDATE ON stocks
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
