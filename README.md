# GrowMore Alpha 🚀

**Institutional-Grade NSE Stock Analytics Platform**

Built for retail investors, swing traders, HNIs, and research analysts. Comparable to Chartink, Screener.in, Trendlyne, and Bloomberg terminals.

---

## Tech Stack (100% Free)

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 + TypeScript + Tailwind CSS + Shadcn UI |
| Backend | Python FastAPI + SQLAlchemy |
| Database | Supabase PostgreSQL (Free Tier) |
| Charts | TradingView Free Widget |
| Data | NSE Bhavcopy + nselib + nsepython |
| AI Research | Google Gemini 1.5 Flash (Free Tier) |
| Alerts | Telegram Bot (Free) + Gmail SMTP |
| Deployment | Vercel (Frontend) + Render (Backend) |

---

## Project Structure

```
Grow_More_Scanner/
├── frontend/          # Next.js 14 App
├── backend/           # FastAPI Python Backend
├── supabase/          # DB migrations + seed data
├── .env               # Environment variables
└── test_connection.py # DB connection test
```

---

## Quick Start

### 1. Setup Database

1. Open [Supabase SQL Editor](https://supabase.com/dashboard)
2. Run `supabase/migrations/001_initial_schema.sql`
3. Run `supabase/seed/nse_stocks_seed.sql`

### 2. Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
cp .env.example .env         # Fill in your values
uvicorn app.main:app --reload --port 8000
```

Backend runs at: http://localhost:8000
API Docs at: http://localhost:8000/docs

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local   # Fill in your values
npm run dev
```

Frontend runs at: http://localhost:3000

### 4. Test Database Connection

```bash
python test_connection.py
```

---

## Environment Variables

### Backend (.env)
```env
DB_HOST=db.zhjiwinodjuwkayuhlwk.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your_password

SUPABASE_URL=https://zhjiwinodjuwkayuhlwk.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key

# Optional - Get free at aistudio.google.com
GEMINI_API_KEY=

# Optional - Get from @BotFather on Telegram
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

# Optional - Gmail with App Password
GMAIL_USER=
GMAIL_APP_PASSWORD=
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://zhjiwinodjuwkayuhlwk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

---

## Features

- 📊 **Dashboard** — Live Nifty50, BankNifty, Sensex, India VIX
- 🔍 **Scanner** — Chartink-like visual stock scanner with 10 presets
- ⚡ **Swing Trades** — Daily watchlist scored 0-100
- 📈 **Charts** — Full TradingView charts with indicators
- 🤖 **AI Research** — Gemini-powered stock analysis
- 🏦 **Institutional** — Bulk/Block deals tracker
- 🗺️ **Sectors** — Heatmap + relative strength
- 💼 **Portfolio** — Track holdings + P&L
- 🔔 **Alerts** — Telegram + Email notifications

---

## ETL Pipeline

Data is automatically downloaded daily at 4:00 PM IST:
1. NSE Bhavcopy (OHLCV data)
2. Delivery data (% delivered)
3. Bulk & Block deals
4. Technical indicators calculated
5. Swing scores computed
6. Alerts fired

---

## Deployment

### Frontend → Vercel
```bash
cd frontend && vercel --prod
```

### Backend → Render
- Connect GitHub repo to Render
- Set environment variables
- Deploy as Web Service

---

## API Documentation

Once backend is running, visit: http://localhost:8000/docs

Key endpoints:
- `GET /api/market/indices` — Live indices
- `GET /api/market/stats` — Market stats
- `GET /api/stocks` — Stock list
- `GET /api/stocks/{symbol}` — Stock detail
- `POST /api/scanner/run` — Run custom scanner
- `GET /api/swing/today` — Swing watchlist
- `GET /api/research/{symbol}` — AI research

---

## License

MIT — Free for personal and commercial use.

Built with ❤️ for Indian retail investors.
