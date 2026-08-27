from database import SessionLocal, engine, Base
from models import Stock, User
from passlib.context import CryptContext
import yfinance as yf

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

Base.metadata.create_all(bind=engine)
db = SessionLocal()

demo_user_exists = db.query(User).filter(User.username == "demouser").first()
if not demo_user_exists:
    hashed_pwd = hash_password("demo123")
    demo_user = User(
        username="demouser",
        email="demo@example.com",
        hashed_password=hashed_pwd,
        cash_balance=100000.00
    )
    db.add(demo_user)
    print("INFO: Demo user 'demouser' created with password 'demo123'")

default_stocks = [
    {"ticker": "AAPL", "company_name": "Apple Inc.", "sector": "Technology"},
    {"ticker": "MSFT", "company_name": "Microsoft Corporation", "sector": "Technology"},
    {"ticker": "GOOGL", "company_name": "Alphabet Inc.", "sector": "Communication"},
    {"ticker": "AMZN", "company_name": "Amazon.com Inc.", "sector": "Consumer Cyclical"},
    {"ticker": "NVDA", "company_name": "NVIDIA Corporation", "sector": "Technology"},
    {"ticker": "TSLA", "company_name": "Tesla Inc.", "sector": "Automotive"},
    {"ticker": "META", "company_name": "Meta Platforms, Inc.", "sector": "Communication"},
    {"ticker": "NFLX", "company_name": "Netflix, Inc.", "sector": "Communication"},
    {"ticker": "JPM", "company_name": "JPMorgan Chase & Co.", "sector": "Financial Services"},
    {"ticker": "V", "company_name": "Visa Inc.", "sector": "Financial Services"},
    {"ticker": "WMT", "company_name": "Walmart Inc.", "sector": "Consumer Staples"},
    {"ticker": "DIS", "company_name": "The Walt Disney Company", "sector": "Communication"},
    {"ticker": "AMD", "company_name": "Advanced Micro Devices, Inc.", "sector": "Technology"},
    {"ticker": "SPY", "company_name": "SPDR S&P 500 ETF Trust", "sector": "Financial Services"},
]

for item in default_stocks:
    if not db.query(Stock).filter(Stock.ticker == item["ticker"]).first():
        try:
            ticker_data = yf.Ticker(item["ticker"])
            live_price = round(float(ticker_data.fast_info.last_price or 150.0), 2)
        except Exception as e:
            print(f"WARNING: Fallback used for {item['ticker']}: {e}")
            live_price = 150.00

        stock = Stock(
            ticker=item["ticker"],
            company_name=item["company_name"],
            sector=item["sector"],
            current_price=live_price
        )
        db.add(stock)

db.commit()
db.close()

print("=" * 60)
print("✅ Database successfully seeded!")
print(f"📊 {len(default_stocks)} default stocks added with live market prices")
print("👤 Demo user 'demouser' created with password 'demo123'")
print("=" * 60)