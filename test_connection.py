from dotenv import load_dotenv
import os
from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

load_dotenv()

host = os.getenv("DB_HOST")
port = os.getenv("DB_PORT")
db = os.getenv("DB_NAME")
user = os.getenv("DB_USER")
password = os.getenv("DB_PASSWORD")

# Encode password so special chars like @ don't break the URL
DATABASE_URL = (
    f"postgresql+psycopg2://{user}:{quote_plus(password)}@{host}:{port}/{db}"
)

try:
    engine = create_engine(DATABASE_URL)

    with engine.connect() as conn:
        result = conn.execute(text("SELECT NOW();"))
        print(result.fetchone())

    print("✅ Connected to Supabase Successfully")

except Exception as e:
    print("❌ Connection Failed")
    print(e)
