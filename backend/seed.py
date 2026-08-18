from database import SessionLocal, engine, Base
from models import Stock, User
import auth
import yfinance as yf

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Add Default Test User (with Auth credentials)
if not db.query(User).filter(User.id == 1).first():
    hashed_pwd = auth.hash_password("password123")
    user = User(
        id=1,
        username="Student Defense",
        email="student@capstone.edu",
        hashed_password=hashed_pwd,
        cash_balance=100000.00
    )
    db.add(user)

# Add Default Market Stocks
default_stocks = [
    {"ticker": "AAPL", "company_name": "Apple Inc.", "sector": "Technology"},
    {"ticker": "MSFT", "company_name": "Microsoft Corporation", "sector": "Technology"},
    {"ticker": "GOOGL", "company_name": "Alphabet Inc.", "sector": "Communication"},
    {"ticker": "AMZN", "company_name": "Amazon.com Inc.", "sector": "Consumer Cyclical"},
    {"ticker": "TSLA", "company_name": "Tesla Inc.", "sector": "Automotive"},
]

for item in default_stocks:
    if not db.query(Stock).filter(Stock.ticker == item["ticker"]).first():
        try:
            ticker_data = yf.Ticker(item["ticker"])
            live_price = round(ticker_data.fast_info.last_price or 150.0, 2)
        except Exception:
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
print("Database successfully seeded with live market prices and user portfolio!")