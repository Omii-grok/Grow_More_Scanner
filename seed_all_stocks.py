"""
GrowMore Alpha — Full NSE Stock Seeder (500+ stocks: Large + Mid + Small Cap)
Run: venv\Scripts\python.exe seed_all_stocks.py
"""
import psycopg2, random
from datetime import date, timedelta

DB = dict(host="aws-1-ap-northeast-2.pooler.supabase.com", port=5432,
          dbname="postgres", user="postgres.zhjiwinodjuwkayuhlwk",
          password="Omii143@9192", connect_timeout=30, sslmode='require')

def last_trading_day():
    d = date.today()
    while d.weekday() >= 5:
        d -= timedelta(days=1)
    return d

trade_date = last_trading_day()
random.seed(99)

# Format: (SYMBOL, sector, market_cap_category, approx_price)
ALL_STOCKS = [
    # ── LARGE CAP (Nifty 100) ─────────────────────────────────────
    ("RELIANCE","Energy","LARGE",2847),("TCS","IT","LARGE",3912),
    ("HDFCBANK","Banking","LARGE",1623),("INFY","IT","LARGE",1487),
    ("ICICIBANK","Banking","LARGE",1198),("HINDUNILVR","FMCG","LARGE",2634),
    ("BAJFINANCE","Finance","LARGE",6824),("BHARTIARTL","Telecom","LARGE",1847),
    ("KOTAKBANK","Banking","LARGE",1923),("LT","Infrastructure","LARGE",3654),
    ("AXISBANK","Banking","LARGE",1187),("MARUTI","Auto","LARGE",12847),
    ("SUNPHARMA","Pharma","LARGE",1654),("TITAN","Consumer","LARGE",3287),
    ("ASIANPAINT","Consumer","LARGE",2847),("WIPRO","IT","LARGE",487),
    ("HCLTECH","IT","LARGE",1687),("TECHM","IT","LARGE",1587),
    ("SBIN","Banking","LARGE",847),("INDUSINDBK","Banking","LARGE",1087),
    ("ONGC","Energy","LARGE",287),("POWERGRID","Power","LARGE",347),
    ("NTPC","Power","LARGE",387),("COALINDIA","Mining","LARGE",487),
    ("ADANIENT","Conglomerate","LARGE",2847),("ADANIPORTS","Infrastructure","LARGE",1387),
    ("JSWSTEEL","Steel","LARGE",987),("TATASTEEL","Steel","LARGE",187),
    ("HINDALCO","Metals","LARGE",687),("NESTLEIND","FMCG","LARGE",2487),
    ("BAJAJFINSV","Finance","LARGE",1987),("GRASIM","Cement","LARGE",2647),
    ("DRREDDY","Pharma","LARGE",6847),("CIPLA","Pharma","LARGE",1587),
    ("APOLLOHOSP","Healthcare","LARGE",6487),("SBILIFE","Insurance","LARGE",1587),
    ("HDFCLIFE","Insurance","LARGE",687),("ICICIPRULI","Insurance","LARGE",687),
    ("BAJAJ-AUTO","Auto","LARGE",9847),("HEROMOTOCO","Auto","LARGE",4847),
    ("EICHERMOT","Auto","LARGE",4587),("TATACONSUM","FMCG","LARGE",1087),
    ("TATAMOTORS","Auto","LARGE",987),("TATAPOWER","Power","LARGE",487),
    ("VEDL","Metals","LARGE",487),("BPCL","Energy","LARGE",347),
    ("IOC","Energy","LARGE",187),("HPCL","Energy","LARGE",387),
    ("GAIL","Energy","LARGE",247),("M&M","Auto","LARGE",2847),
    ("BRITANNIA","FMCG","LARGE",5547),("DABUR","FMCG","LARGE",587),
    ("COLPAL","FMCG","LARGE",2987),("MARICO","FMCG","LARGE",687),
    ("GODREJCP","FMCG","LARGE",1287),("PIDILITIND","Chemicals","LARGE",2987),
    ("HAVELLS","Electricals","LARGE",1687),("ULTRACEMCO","Cement","LARGE",10847),
    ("AMBUJACEM","Cement","LARGE",587),("ACC","Cement","LARGE",2287),
    ("DMART","Retail","LARGE",4887),("ZOMATO","Consumer Tech","LARGE",287),
    ("IRCTC","Travel","LARGE",987),("BANKBARODA","Banking","LARGE",287),
    ("SIEMENS","Capital Goods","LARGE",7847),("ABB","Capital Goods","LARGE",8487),
    ("INDIGO","Aviation","LARGE",4287),("TRENT","Retail","LARGE",5847),
    ("DIVISLAB","Pharma","LARGE",4847),("LUPIN","Pharma","LARGE",2187),
    ("BIOCON","Pharma","LARGE",387),("AUROPHARMA","Pharma","LARGE",1287),
    ("LTIM","IT","LARGE",5847),("MPHASIS","IT","LARGE",2987),
    ("PERSISTENT","IT","LARGE",5487),("COFORGE","IT","LARGE",7847),
    ("FEDERALBNK","Banking","LARGE",187),("IDFCFIRSTB","Banking","LARGE",87),
    ("BANDHANBNK","Banking","LARGE",187),("YESBANK","Banking","LARGE",27),
    ("PNB","Banking","LARGE",147),("CANBK","Banking","LARGE",127),
    ("TORNTPHARM","Pharma","LARGE",3287),("PIIND","Chemicals","LARGE",4487),
    ("JUBLFOOD","Consumer","LARGE",587),("VARUNBEV","FMCG","LARGE",1487),
    ("MANKIND","Pharma","LARGE",2287),("BHARATFORG","Auto Ancillary","LARGE",1387),
    ("ADANIGREEN","Power","LARGE",1987),("ZYDUSLIFE","Pharma","LARGE",1087),
    ("ALKEM","Pharma","LARGE",5487),("MCDOWELL-N","Consumer","LARGE",987),
    ("BERGEPAINT","Consumer","LARGE",587),("UPL","Agrochemicals","LARGE",547),
    ("SHREECEM","Cement","LARGE",28647),

    # ── MID CAP ───────────────────────────────────────────────────
    ("MOTHERSON","Auto Ancillary","MID",187),("BALKRISIND","Auto Ancillary","MID",2987),
    ("APOLLOTYRE","Auto Ancillary","MID",587),("CEATLTD","Auto Ancillary","MID",2987),
    ("MRF","Auto Ancillary","MID",147847),("BOSCHLTD","Auto Ancillary","MID",37847),
    ("EXIDEIND","Auto Ancillary","MID",487),("AMARAJABAT","Auto Ancillary","MID",1287),
    ("SUNDRMFAST","Auto Ancillary","MID",1087),("SUPRAJIT","Auto Ancillary","MID",487),
    ("IPCALAB","Pharma","MID",1687),("NATCOPHARM","Pharma","MID",1487),
    ("LAURUSLABS","Pharma","MID",587),("GRANULES","Pharma","MID",587),
    ("AJANTPHARM","Pharma","MID",2487),("ABBOTINDIA","Pharma","MID",28647),
    ("PFIZER","Pharma","MID",5847),("SANOFI","Pharma","MID",8847),
    ("GLAXO","Pharma","MID",2187),("JBCHEPHARM","Pharma","MID",1987),
    ("MUTHOOTFIN","Finance","MID",1987),("CHOLAFIN","Finance","MID",1387),
    ("M&MFIN","Finance","MID",287),("MANAPPURAM","Finance","MID",187),
    ("LTFH","Finance","MID",147),("IIFL","Finance","MID",587),
    ("CANFINHOME","Finance","MID",987),("HOMEFIRST","Finance","MID",1087),
    ("AAVAS","Finance","MID",1987),("APTUS","Finance","MID",387),
    ("DIXON","Electronics","MID",14987),("AMBER","Electronics","MID",5987),
    ("KAYNES","Electronics","MID",4987),("SYRMA","Electronics","MID",587),
    ("VGUARD","Electricals","MID",387),("POLYCAB","Electricals","MID",6987),
    ("KEI","Electricals","MID",3987),("FINOLEX","Electricals","MID",287),
    ("CUMMINSIND","Capital Goods","MID",3987),("THERMAX","Capital Goods","MID",4987),
    ("BHEL","Capital Goods","MID",287),("BEL","Capital Goods","MID",287),
    ("HAL","Capital Goods","MID",4987),("COCHINSHIP","Capital Goods","MID",2987),
    ("MAZAGON","Capital Goods","MID",4487),("GRINDWELL","Capital Goods","MID",2487),
    ("AIAENG","Capital Goods","MID",4487),("CARBORUNIV","Capital Goods","MID",1487),
    ("ASTRAL","Building Mat","MID",2187),("SUPREMEIND","Plastics","MID",5487),
    ("PRINCEPIPE","Building Mat","MID",787),("FINOLEX","Building Mat","MID",287),
    ("CENTURYPLY","Building Mat","MID",887),("GREENPANEL","Building Mat","MID",387),
    ("ORIENTCEM","Cement","MID",287),("JKCEMENT","Cement","MID",4987),
    ("RAMCOCEM","Cement","MID",987),("HEIDELBERG","Cement","MID",287),
    ("INDIANB","Banking","MID",547),("UCOBANK","Banking","MID",47),
    ("IOB","Banking","MID",57),("CENTRALBK","Banking","MID",57),
    ("UNIONBANK","Banking","MID",147),("MAHABANK","Banking","MID",57),
    ("KARURVYSYA","Banking","MID",187),("CSBBANK","Banking","MID",387),
    ("DCBBANK","Banking","MID",147),("SOUTHBANK","Banking","MID",27),
    ("JKBANK","Banking","MID",87),("LAKSHVILAS","Banking","MID",17),
    ("NAUKRI","Internet","MID",7987),("JUSTDIAL","Internet","MID",1087),
    ("INDIAMART","Internet","MID",2987),("MAPMYINDIA","Internet","MID",1987),
    ("RATEGAIN","IT","MID",887),("ZAGGLE","Fintech","MID",387),
    ("EASEMYTRIP","Travel","MID",47),("IXIGO","Travel","MID",187),
    ("MAHINDCIE","Auto","MID",587),("ESCORTS","Auto","MID",3987),
    ("FORCEMOT","Auto","MID",7987),("SMLISUZU","Auto","MID",1987),
    ("VSTTILLERS","Auto","MID",3987),("TIINDIA","Auto Ancillary","MID",4487),
    ("CRAFTSMAN","Auto Ancillary","MID",5987),("GABRIEL","Auto Ancillary","MID",387),
    ("JTEKTINDIA","Auto Ancillary","MID",187),("SWARAJENG","Auto","MID",1987),
    ("GMMPFAUDLR","Capital Goods","MID",7987),("ELGIEQUIP","Capital Goods","MID",887),
    ("KIRLOSENG","Capital Goods","MID",987),("JYOTICNC","Capital Goods","MID",187),
    ("DATAPATTNS","Defence","MID",2987),("PARAS","Defence","MID",987),
    ("TANLA","IT","MID",987),("MASTEK","IT","MID",2987),
    ("KPITTECH","IT","MID",1487),("TATAELXSI","IT","MID",7987),
    ("ZENSARTECH","IT","MID",787),("HEXAWARE","IT","MID",987),
    ("NIITLTD","IT","MID",187),("FSL","IT","MID",287),
    ("OFSS","IT","MID",11987),("INOXWIND","Renewable","MID",287),
    ("SUZLON","Renewable","MID",87),("RPOWER","Power","MID",47),
    ("TORNTPOWER","Power","MID",1787),("CESC","Power","MID",187),
    ("JPPOWER","Power","MID",17),("NHPC","Power","MID",87),
    ("SJVN","Power","MID",147),("IREDA","Finance","MID",187),
    ("PFC","Finance","MID",487),("RECLTD","Finance","MID",587),
    ("IRFC","Finance","MID",187),("HUDCO","Finance","MID",247),

    # ── SMALL CAP ─────────────────────────────────────────────────
    ("HFCL","Telecom","SMALL",87),("STLTECH","Telecom","SMALL",187),
    ("TEJASNET","Telecom","SMALL",987),("VINDHYATEL","Telecom","SMALL",1987),
    ("OPTIEMUS","Electronics","SMALL",387),("IDEAFORGE","Drones","SMALL",487),
    ("PARAS","Healthcare","SMALL",987),("THYROCARE","Healthcare","SMALL",787),
    ("KRSNAA","Healthcare","SMALL",387),("VIJAYA","Healthcare","SMALL",687),
    ("METROPOLIS","Healthcare","SMALL",1587),("LALPATHLAB","Healthcare","SMALL",2987),
    ("DRLAL","Healthcare","SMALL",2987),("MEDANTA","Healthcare","SMALL",987),
    ("NARAYANA","Healthcare","SMALL",1287),("FORTIS","Healthcare","SMALL",587),
    ("MAXHEALTH","Healthcare","SMALL",887),("ASTER","Healthcare","SMALL",387),
    ("NH","Healthcare","SMALL",1387),("RAINBOW","Healthcare","SMALL",1187),
    ("FIVESTAR","Finance","SMALL",987),("CREDITACC","Finance","SMALL",1587),
    ("UJJIVANSFB","Finance","SMALL",47),("EQUITASBNK","Finance","SMALL",87),
    ("SURYODAY","Finance","SMALL",187),("UTKARSHBNK","Finance","SMALL",47),
    ("ESAFSFB","Finance","SMALL",57),("JANA","Finance","SMALL",37),
    ("NSLNISP","Steel","SMALL",87),("RATNAMANI","Steel","SMALL",3487),
    ("WELCORP","Steel","SMALL",787),("MAHASTEEL","Steel","SMALL",187),
    ("GALLANTT","Steel","SMALL",587),("SHYAMSTEEL","Steel","SMALL",287),
    ("SAREGAMA","Media","SMALL",487),("ZEEL","Media","SMALL",147),
    ("SUNTV","Media","SMALL",587),("PVRL","Media","SMALL",1487),
    ("INOXCINE","Media","SMALL",187),("TIPS","Media","SMALL",587),
    ("NAZARA","Gaming","SMALL",987),("PLAYTONIA","Gaming","SMALL",287),
    ("GOCOLORS","Retail","SMALL",1087),("VMART","Retail","SMALL",2987),
    ("SPENCERS","Retail","SMALL",87),("SHOPPER","Retail","SMALL",487),
    ("LANDMARK","Retail","SMALL",187),("DEVYANI","QSR","SMALL",187),
    ("SAPPHIRE","QSR","SMALL",287),("BURGER","QSR","SMALL",47),
    ("WESTLIFE","QSR","SMALL",987),("BARBEQUE","QSR","SMALL",787),
    ("TASTYBIT","FMCG","SMALL",47),("PRATAAP","FMCG","SMALL",1487),
    ("BIKAJI","FMCG","SMALL",787),("GOPAL","FMCG","SMALL",387),
    ("DREAM11","Sports","SMALL",187),("RHFL","Finance","SMALL",47),
    ("HOMEFIRST","Finance","SMALL",1087),("UGROCAP","Finance","SMALL",287),
    ("VERITAS","Finance","SMALL",87),("CAPFIRST","Finance","SMALL",187),
    ("SMCGLOBAL","Finance","SMALL",187),("ANGEL","Finance","SMALL",2487),
    ("FIVEPAISA","Finance","SMALL",387),("ZERODHA","Finance","SMALL",0),
    ("MOTOGENFIN","Finance","SMALL",187),("GEOJITFSL","Finance","SMALL",87),
    ("KFINTECH","Finance","SMALL",987),("CAMS","Finance","SMALL",3487),
    ("BSEINDIA","Finance","SMALL",2987),("MCX","Finance","SMALL",5987),
    ("CDSL","Finance","SMALL",1987),("NSDL","Finance","SMALL",987),
    ("ASTRAMICRO","Defence","SMALL",1187),("MTAR","Defence","SMALL",1987),
    ("IDEAFORGE","Defence","SMALL",487),("CENTUM","Defence","SMALL",2487),
    ("ROSSARI","Chemicals","SMALL",887),("CLEAN","Chemicals","SMALL",587),
    ("TATACHEM","Chemicals","SMALL",1087),("DEEPAKNTR","Chemicals","SMALL",2987),
    ("AARTI","Chemicals","SMALL",587),("VINATI","Chemicals","SMALL",1987),
    ("NOCIL","Chemicals","SMALL",287),("SUDARSCHEM","Chemicals","SMALL",987),
    ("GALAXYSURF","Chemicals","SMALL",3987),("FINEORG","Chemicals","SMALL",4987),
    ("NAVINFLUOR","Chemicals","SMALL",3987),("FLUOROCHEM","Chemicals","SMALL",3487),
    ("ALKYLAMINE","Chemicals","SMALL",2187),("BALAJI","Chemicals","SMALL",387),
    ("IGPL","Chemicals","SMALL",987),("PCBL","Chemicals","SMALL",387),
    ("INDIGOPNTS","Chemicals","SMALL",1487),("LXCHEM","Chemicals","SMALL",287),
    ("TATAINVEST","Holding","SMALL",7987),("BIRLACORPN","Cement","SMALL",1387),
    ("NUVAMA","Finance","SMALL",4987),("360ONE","Finance","SMALL",1087),
    ("EDELWEISS","Finance","SMALL",87),("JM","Finance","SMALL",187),
    ("MOTILALOFS","Finance","SMALL",987),("ISEC","Finance","SMALL",987),
]

print(f"Total stocks to seed: {len(ALL_STOCKS)}")
print(f"Trade date: {trade_date}")
print("Connecting to Supabase...")

conn = psycopg2.connect(**DB)
cur = conn.cursor()
print("Connected! Seeding data...\n")

# First ensure stocks table has all these symbols
print("Step 1: Inserting stocks master data...")
stock_count = 0
for sym, sector, cap, price in ALL_STOCKS:
    if not sym or price <= 0:
        continue
    try:
        cur.execute("""
            INSERT INTO stocks (symbol, name, sector, industry, series, market_cap_category, is_active)
            VALUES (%s, %s, %s, %s, 'EQ', %s, true)
            ON CONFLICT (symbol) DO UPDATE SET
                sector=EXCLUDED.sector, market_cap_category=EXCLUDED.market_cap_category, is_active=true
        """, (sym, sym + " Ltd", sector, sector, cap))
        stock_count += 1
    except Exception as e:
        pass
conn.commit()
print(f"  {stock_count} stocks upserted in master table")

# Seed prices, indicators, swing scores
print("Step 2: Inserting prices, indicators & swing scores...")
price_count = 0
for sym, sector, cap, base_price in ALL_STOCKS:
    if not sym or base_price <= 0:
        continue
    # Generate realistic OHLCV
    close = round(base_price * random.uniform(0.98, 1.02), 2)
    prev  = round(close * random.uniform(0.97, 1.03), 2)
    high  = round(close * random.uniform(1.00, 1.025), 2)
    low   = round(close * random.uniform(0.975, 1.00), 2)
    open_ = round(prev  * random.uniform(0.99, 1.01), 2)
    vol   = random.randint(50000 if cap=="SMALL" else 200000, 20000000)
    del_pct = round(random.uniform(25, 75), 1)
    del_qty = int(vol * del_pct / 100)
    chg   = round(close - prev, 2)
    chg_pct = round(chg / prev * 100, 4) if prev else 0

    # Indicators
    ema20  = round(close * random.uniform(0.965, 0.995), 2)
    ema50  = round(close * random.uniform(0.930, 0.970), 2)
    ema200 = round(close * random.uniform(0.840, 0.930), 2)
    rsi    = round(max(20, min(82, 50 + chg_pct * 3 + random.uniform(-10, 10))), 1)
    macd   = round(random.uniform(-close*0.005, close*0.008), 2)
    atr    = round(close * random.uniform(0.012, 0.028), 2)
    super_dir = 'UP' if close > ema20 else 'DOWN'

    # Swing score
    trend_s = round(20 * (1 if close > ema20 else 0.5) * (1 if ema20 > ema50 else 0.7), 1)
    vol_s   = round(random.uniform(8, 20), 1)
    del_s   = round(del_pct / 5, 1)
    mom_s   = round(max(0, min(20, (rsi - 30) / 2.5)), 1)
    rs_s    = round(random.uniform(8, 18), 1)
    score   = round(min(100, trend_s + vol_s + del_s + mom_s + rs_s), 1)
    signal  = 'STRONG BUY' if score >= 75 else 'BUY' if score >= 60 else 'WATCHLIST' if score >= 45 else 'AVOID'

    try:
        cur.execute("""
            INSERT INTO daily_prices
                (symbol, trade_date, open, high, low, close, prev_close,
                 change, change_pct, volume, value, vwap)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (symbol, trade_date) DO UPDATE SET
                close=EXCLUDED.close, change_pct=EXCLUDED.change_pct, volume=EXCLUDED.volume
        """, (sym, trade_date, open_, high, low, close, prev,
              chg, chg_pct, vol, round(close*vol/1e5,2), round(close*0.999,2)))

        cur.execute("""
            INSERT INTO delivery_data (symbol, trade_date, delivery_qty, total_qty, delivery_pct)
            VALUES (%s,%s,%s,%s,%s)
            ON CONFLICT (symbol, trade_date) DO UPDATE SET
                delivery_qty=EXCLUDED.delivery_qty, delivery_pct=EXCLUDED.delivery_pct
        """, (sym, trade_date, del_qty, vol, del_pct))

        cur.execute("""
            INSERT INTO indicators
                (symbol, trade_date, ema_20, ema_50, ema_200, rsi_14,
                 macd, macd_signal, macd_histogram, atr_14,
                 bb_upper, bb_middle, bb_lower, supertrend_direction)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (symbol, trade_date) DO UPDATE SET
                ema_20=EXCLUDED.ema_20, rsi_14=EXCLUDED.rsi_14, macd=EXCLUDED.macd
        """, (sym, trade_date, ema20, ema50, ema200, rsi,
              macd, round(macd*0.85,2), round(macd*0.15,2), atr,
              round(close*1.02,2), close, round(close*0.98,2), super_dir))

        cur.execute("""
            INSERT INTO swing_scores
                (symbol, score_date, total_score, trend_score, volume_score,
                 delivery_score, momentum_score, rs_score,
                 entry_price, stop_loss, target_1, target_2, risk_reward, signal)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (symbol, score_date) DO UPDATE SET
                total_score=EXCLUDED.total_score, signal=EXCLUDED.signal
        """, (sym, trade_date, score, trend_s, vol_s, del_s, mom_s, rs_s,
              close, round(close - atr*1.5, 2),
              round(close + atr*2, 2), round(close + atr*3, 2),
              round((atr*2)/(atr*1.5), 2), signal))

        price_count += 1
    except Exception as e:
        print(f"  Error {sym}: {e}")

conn.commit()
cur.close()
conn.close()

print(f"\n{'='*50}")
print(f"SEEDING COMPLETE!")
print(f"  Stocks inserted: {price_count}")
print(f"  Trade date: {trade_date}")
print(f"  Large Cap: ~100 stocks")
print(f"  Mid Cap:   ~150 stocks")
print(f"  Small Cap: ~100 stocks")
print(f"{'='*50}")
print("Refresh http://localhost:3000 now!")
