from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import yfinance as yf

from database import SessionLocal, engine, Base
import models
import schemas
import auth


# ============================================================
# NEW PYDANTIC SCHEMA FOR DEPOSITS
# ============================================================

class DepositRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount to deposit into account (must be greater than 0)")


# ============================================================
# LIVE MARKET PRICE HELPER
# ============================================================

def fetch_live_price(ticker_symbol: str, fallback_price: float = 150.0) -> float:
    """Fetches real-time stock price from Yahoo Finance."""
    try:
        ticker = yf.Ticker(ticker_symbol)
        price = ticker.fast_info.last_price
        if price and price > 0:
            return round(float(price), 2)
    except Exception as e:
        print(f"WARNING: Failed to fetch live price for {ticker_symbol}: {e}")
    
    return round(fallback_price, 2)


# ============================================================
# DATABASE INITIALIZATION & LIFESPAN (SEEDING)
# ============================================================

Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic: Seed initial stock data if empty
    db = SessionLocal()
    try:
        if db.query(models.Stock).count() == 0:
            initial_stocks = [
                models.Stock(ticker="AAPL", company_name="Apple Inc.", current_price=185.50),
                models.Stock(ticker="TSLA", company_name="Tesla Inc.", current_price=240.20),
                models.Stock(ticker="MSFT", company_name="Microsoft Corp.", current_price=410.10),
                models.Stock(ticker="GOOGL", company_name="Alphabet Inc.", current_price=175.80),
            ]
            db.add_all(initial_stocks)
            db.commit()
            print("INFO: Initial stock database seeded successfully.")
    except Exception as e:
        db.rollback()
        print(f"WARNING: Database seeding skipped or failed: {e}")
    finally:
        db.close()
    
    yield  # Application runs while yielded


# ============================================================
# CREATE FASTAPI APP
# ============================================================

app = FastAPI(
    title="Stock IMS API",
    version="1.0.0",
    lifespan=lifespan
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# DATABASE DEPENDENCY
# ============================================================

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================================
# PUBLIC ENDPOINTS
# ============================================================

@app.get("/", tags=["Health"])
def read_root():
    return {
        "status": "online",
        "message": "Stock IMS API is operational"
    }


# ============================================================
# AUTHENTICATION ENDPOINTS
# ============================================================

@app.post("/api/v1/auth/register", status_code=status.HTTP_201_CREATED, tags=["Auth"])
def register(
    user_data: schemas.UserRegister,
    db: Session = Depends(get_db)
):
    if db.query(models.User).filter(models.User.username == user_data.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )

    if db.query(models.User).filter(models.User.email == user_data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    hashed_pwd = auth.hash_password(user_data.password)
    new_user = models.User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_pwd,
        cash_balance=100000.0
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = auth.create_access_token(new_user.id, new_user.username)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": new_user.id,
            "username": new_user.username,
            "email": new_user.email,
            "cash_balance": new_user.cash_balance
        }
    }


@app.post("/api/v1/auth/login", tags=["Auth"])
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()

    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    token = auth.create_access_token(user.id, user.username)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "cash_balance": user.cash_balance
        }
    }


# ============================================================
# USER & ACCOUNT ENDPOINTS
# ============================================================

@app.get("/api/v1/user/me", response_model=schemas.UserOut, tags=["User"])
def get_user_me(
    current_user: dict = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


@app.post("/api/v1/user/deposit", tags=["User"])
def deposit_funds(
    deposit: DepositRequest,
    current_user: dict = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Allows an authenticated user to deposit cash into their account balance."""
    user = db.query(models.User).filter(models.User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    user.cash_balance += deposit.amount
    db.commit()
    db.refresh(user)

    return {
        "status": "SUCCESS",
        "message": f"Successfully deposited ${deposit.amount:,.2f}",
        "new_balance": round(user.cash_balance, 2)
    }


# ============================================================
# MARKET & TRADING ENDPOINTS
# ============================================================

@app.get("/api/v1/stocks", response_model=List[schemas.StockResponse], tags=["Stocks"])
def get_stocks(db: Session = Depends(get_db)):
    stocks = db.query(models.Stock).all()
    result = []

    for s in stocks:
        live_price = fetch_live_price(s.ticker, fallback_price=s.current_price)
        
        # Sync live price back to DB cache
        s.current_price = live_price
        db.commit()

        result.append({
            "ticker": s.ticker,
            "company_name": s.company_name,
            "current_price": live_price
        })

    return result


@app.get("/api/v1/portfolio", tags=["Portfolio"])
def get_portfolio(
    current_user: dict = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    holdings = db.query(models.Portfolio).filter(
        models.Portfolio.user_id == current_user["user_id"]
    ).all()

    result = []
    for h in holdings:
        db_stock = db.query(models.Stock).filter(models.Stock.ticker == h.ticker).first()
        fallback = db_stock.current_price if db_stock else h.avg_price

        # Evaluate holding at real-time market price
        current_price = fetch_live_price(h.ticker, fallback_price=fallback)
        total_value = h.quantity * current_price
        pnl = (current_price - h.avg_price) * h.quantity

        result.append({
            "ticker": h.ticker,
            "quantity": h.quantity,
            "avg_price": round(h.avg_price, 2),
            "current_price": current_price,
            "total_value": round(total_value, 2),
            "pnl": round(pnl, 2)
        })

    return result


@app.get("/api/v1/trades/history", tags=["Trades"])
def get_trade_history(
    current_user: dict = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    orders = (
        db.query(models.Order)
        .filter(models.Order.user_id == current_user["user_id"])
        .order_by(models.Order.id.desc())
        .all()
    )

    return [
        {
            "id": o.id,
            "ticker": o.ticker,
            "type": o.type.value if hasattr(o.type, "value") else str(o.type),
            "quantity": o.quantity,
            "executed_price": o.executed_price,
            "total_amount": o.total_amount
        }
        for o in orders
    ]


@app.post("/api/v1/trade/execute", tags=["Trades"])
def execute_trade(
    trade: schemas.TradeRequest,
    current_user: dict = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    db_stock = db.query(models.Stock).filter(models.Stock.ticker == trade.ticker).first()
    fallback = db_stock.current_price if db_stock else 150.0

    # 1. Fetch exact live market price at moment of execution
    executed_price = fetch_live_price(trade.ticker, fallback_price=fallback)
    total_cost = round(executed_price * trade.quantity, 2)

    if db_stock:
        db_stock.current_price = executed_price

    # --------------------------------------------------------
    # BUY ORDER
    # --------------------------------------------------------
    if trade.trade_type == schemas.OrderTypeEnum.BUY:
        if user.cash_balance < total_cost:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient cash balance. Requires ${total_cost:,.2f}"
            )

        user.cash_balance -= total_cost

        holding = db.query(models.Portfolio).filter(
            models.Portfolio.user_id == user.id,
            models.Portfolio.ticker == trade.ticker
        ).first()

        if holding:
            new_qty = holding.quantity + trade.quantity
            holding.avg_price = ((holding.quantity * holding.avg_price) + total_cost) / new_qty
            holding.quantity = new_qty
        else:
            new_holding = models.Portfolio(
                user_id=user.id,
                ticker=trade.ticker,
                quantity=trade.quantity,
                avg_price=executed_price
            )
            db.add(new_holding)

    # --------------------------------------------------------
    # SELL ORDER
    # --------------------------------------------------------
    elif trade.trade_type == schemas.OrderTypeEnum.SELL:
        holding = db.query(models.Portfolio).filter(
            models.Portfolio.user_id == user.id,
            models.Portfolio.ticker == trade.ticker
        ).first()

        if not holding or holding.quantity < trade.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient stock quantity to sell"
            )

        user.cash_balance += total_cost
        holding.quantity -= trade.quantity

        if holding.quantity == 0:
            db.delete(holding)

    # --------------------------------------------------------
    # SAVE AUDIT ORDER
    # --------------------------------------------------------
    order = models.Order(
        user_id=user.id,
        ticker=trade.ticker,
        type=models.OrderType(trade.trade_type.value),
        quantity=trade.quantity,
        executed_price=executed_price,
        total_amount=total_cost
    )

    db.add(order)
    db.commit()

    return {
        "message": f"Successfully executed {trade.trade_type.value} order for {trade.quantity} shares of {trade.ticker} at ${executed_price:,.2f}/share"
    }