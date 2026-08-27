from typing import List
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import yfinance as yf

from database import engine, Base, get_db
import models
import schemas
import auth

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Stock IMS API",
    version="1.0.0",
    description="Stock Inventory Management System API - BSC Standard"
)

# Robust CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Include Auth Router
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])

# Resilient helper function to fetch live price
def fetch_live_price(ticker_symbol: str, fallback_price: float = 150.0) -> float:
    try:
        ticker = yf.Ticker(ticker_symbol)
        
        # Try fast_info first
        if hasattr(ticker, "fast_info"):
            price = getattr(ticker.fast_info, "last_price", None) or getattr(ticker.fast_info, "previous_close", None)
            if price and price > 0:
                return round(float(price), 2)
        
        # Fallback to history lookup if fast_info fails or returns empty
        hist = ticker.history(period="1d")
        if not hist.empty and "Close" in hist:
            price = hist["Close"].iloc[-1]
            if price and price > 0:
                return round(float(price), 2)

    except Exception as e:
        print(f"WARNING: Failed to fetch live price for {ticker_symbol}: {e}")
    
    return round(fallback_price, 2)

# Health Check
@app.get("/", tags=["Health"])
def read_root():
    return {
        "status": "online",
        "message": "Stock IMS API is operational",
        "version": "1.0.0"
    }

# ============================================
# DEPOSIT & WITHDRAW ENDPOINTS
# ============================================

@app.post("/api/v1/deposit", response_model=schemas.TransactionResponse, tags=["Cash Management"])
def deposit(
    deposit_data: schemas.DepositRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if deposit_data.amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Deposit amount must be greater than 0"
        )
    
    current_user.cash_balance += deposit_data.amount
    
    transaction = models.CashTransaction(
        user_id=current_user.id,
        transaction_type=models.TransactionType.DEPOSIT,
        amount=deposit_data.amount,
        balance_after=current_user.cash_balance,
        timestamp=datetime.now(timezone.utc)
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    
    return schemas.TransactionResponse(
        id=transaction.id,
        user_id=transaction.user_id,
        transaction_type=transaction.transaction_type.value if hasattr(transaction.transaction_type, 'value') else str(transaction.transaction_type),
        amount=transaction.amount,
        balance_after=transaction.balance_after,
        timestamp=transaction.timestamp
    )

@app.post("/api/v1/withdraw", response_model=schemas.TransactionResponse, tags=["Cash Management"])
def withdraw(
    withdraw_data: schemas.WithdrawRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if withdraw_data.amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Withdrawal amount must be greater than 0"
        )
    
    if current_user.cash_balance < withdraw_data.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient cash balance. You have ${current_user.cash_balance:,.2f}"
        )
    
    current_user.cash_balance -= withdraw_data.amount
    
    transaction = models.CashTransaction(
        user_id=current_user.id,
        transaction_type=models.TransactionType.WITHDRAW,
        amount=withdraw_data.amount,
        balance_after=current_user.cash_balance,
        timestamp=datetime.now(timezone.utc)
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    
    return schemas.TransactionResponse(
        id=transaction.id,
        user_id=transaction.user_id,
        transaction_type=transaction.transaction_type.value if hasattr(transaction.transaction_type, 'value') else str(transaction.transaction_type),
        amount=transaction.amount,
        balance_after=transaction.balance_after,
        timestamp=transaction.timestamp
    )

@app.get("/api/v1/transactions", response_model=List[schemas.TransactionResponse], tags=["Cash Management"])
def get_transactions(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50
):
    transactions = db.query(models.CashTransaction).filter(
        models.CashTransaction.user_id == current_user.id
    ).order_by(models.CashTransaction.timestamp.desc()).limit(limit).all()
    
    return [schemas.TransactionResponse(
        id=t.id,
        user_id=t.user_id,
        transaction_type=t.transaction_type.value if hasattr(t.transaction_type, 'value') else str(t.transaction_type),
        amount=t.amount,
        balance_after=t.balance_after,
        timestamp=t.timestamp
    ) for t in transactions]

# ============================================
# STOCK ENDPOINTS
# ============================================

@app.get("/api/v1/stocks", response_model=List[schemas.StockResponse], tags=["Stocks"])
def get_stocks(db: Session = Depends(get_db)):
    stocks = db.query(models.Stock).all()
    result = []
    for s in stocks:
        live_price = fetch_live_price(s.ticker, fallback_price=s.current_price)
        s.current_price = live_price
        db.commit()
        result.append(schemas.StockResponse(
            ticker=s.ticker,
            company_name=s.company_name,
            sector=s.sector,
            current_price=live_price,
            updated_at=s.updated_at
        ))
    return result

@app.get("/api/v1/stocks/search/{ticker}", response_model=schemas.StockResponse, tags=["Stocks"])
def search_stock(ticker: str, db: Session = Depends(get_db)):
    ticker_upper = ticker.upper().strip()
    db_stock = db.query(models.Stock).filter(models.Stock.ticker == ticker_upper).first()
    
    if db_stock:
        live_price = fetch_live_price(ticker_upper, db_stock.current_price)
        db_stock.current_price = live_price
        db.commit()
        return schemas.StockResponse(
            ticker=db_stock.ticker,
            company_name=db_stock.company_name,
            sector=db_stock.sector,
            current_price=live_price,
            updated_at=db_stock.updated_at
        )

    try:
        live_price = fetch_live_price(ticker_upper, fallback_price=0.0)

        if live_price <= 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stock ticker '{ticker_upper}' not found or unavailable."
            )

        yticker = yf.Ticker(ticker_upper)
        try:
            meta = yticker.info
            company_name = meta.get("longName") or meta.get("shortName") or f"{ticker_upper} Corp"
            sector = meta.get("sector", "General Market")
        except Exception:
            company_name = f"{ticker_upper} Corp"
            sector = "General Market"

        new_stock = models.Stock(
            ticker=ticker_upper,
            company_name=company_name,
            sector=sector,
            current_price=live_price
        )
        db.add(new_stock)
        db.commit()
        db.refresh(new_stock)

        return schemas.StockResponse(
            ticker=new_stock.ticker,
            company_name=new_stock.company_name,
            sector=new_stock.sector,
            current_price=new_stock.current_price,
            updated_at=new_stock.updated_at
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unable to fetch ticker '{ticker_upper}': {str(e)}"
        )

# ============================================
# TRADING ENDPOINTS
# ============================================

@app.post("/api/v1/trade", response_model=schemas.OrderOut, tags=["Trading"])
def trade(
    trade: schemas.TradeRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    ticker_upper = trade.ticker.upper().strip()
    
    stock = db.query(models.Stock).filter(models.Stock.ticker == ticker_upper).first()
    if not stock:
        live_price = fetch_live_price(ticker_upper, fallback_price=0.0)
        if live_price <= 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stock ticker '{ticker_upper}' not found."
            )
        
        yticker = yf.Ticker(ticker_upper)
        try:
            meta = yticker.info
            company_name = meta.get("longName") or meta.get("shortName") or f"{ticker_upper} Corp"
            sector = meta.get("sector", "General Market")
        except Exception:
            company_name = f"{ticker_upper} Corp"
            sector = "General Market"
            
        stock = models.Stock(
            ticker=ticker_upper,
            company_name=company_name,
            sector=sector,
            current_price=live_price
        )
        db.add(stock)
        db.commit()
        db.refresh(stock)
    
    live_price = fetch_live_price(ticker_upper, stock.current_price)
    stock.current_price = live_price
    db.commit()
    
    total_cost = live_price * trade.quantity
    
    if trade.trade_type == schemas.OrderTypeEnum.BUY:
        if current_user.cash_balance < total_cost:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient cash balance. You have ${current_user.cash_balance:,.2f} but need ${total_cost:,.2f}"
            )
        
        current_user.cash_balance -= total_cost
        
        portfolio = db.query(models.Portfolio).filter(
            models.Portfolio.user_id == current_user.id,
            models.Portfolio.ticker == ticker_upper
        ).first()
        
        if portfolio:
            total_quantity = portfolio.quantity + trade.quantity
            total_cost_basis = (portfolio.avg_price * portfolio.quantity) + total_cost
            portfolio.avg_price = total_cost_basis / total_quantity
            portfolio.quantity = total_quantity
        else:
            portfolio = models.Portfolio(
                user_id=current_user.id,
                ticker=ticker_upper,
                quantity=trade.quantity,
                avg_price=live_price
            )
            db.add(portfolio)
    
    else:  # SELL
        portfolio = db.query(models.Portfolio).filter(
            models.Portfolio.user_id == current_user.id,
            models.Portfolio.ticker == ticker_upper
        ).first()
        
        if not portfolio or portfolio.quantity < trade.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient shares to sell. You have {portfolio.quantity if portfolio else 0} shares"
            )
        
        current_user.cash_balance += total_cost
        
        portfolio.quantity -= trade.quantity
        if portfolio.quantity == 0:
            db.delete(portfolio)
    
    order = models.Order(
        user_id=current_user.id,
        ticker=ticker_upper,
        type=trade.trade_type.value,
        quantity=trade.quantity,
        executed_price=live_price,
        total_amount=total_cost
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    
    return schemas.OrderOut(
        id=order.id,
        ticker=order.ticker,
        type=order.type.value if hasattr(order.type, 'value') else str(order.type),
        quantity=order.quantity,
        executed_price=order.executed_price,
        total_amount=order.total_amount,
        timestamp=order.timestamp
    )

# ============================================
# PORTFOLIO & ORDERS ENDPOINTS
# ============================================

@app.get("/api/v1/portfolio", response_model=List[schemas.PortfolioOut], tags=["Portfolio"])
def get_portfolio(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    portfolios = db.query(models.Portfolio).filter(models.Portfolio.user_id == current_user.id).all()
    
    result = []
    for p in portfolios:
        stock = db.query(models.Stock).filter(models.Stock.ticker == p.ticker).first()
        current_price = stock.current_price if stock else p.avg_price
        total_value = current_price * p.quantity
        pnl = total_value - (p.avg_price * p.quantity)
        
        result.append(schemas.PortfolioOut(
            ticker=p.ticker,
            quantity=p.quantity,
            avg_price=p.avg_price,
            current_price=current_price,
            total_value=total_value,
            pnl=pnl
        ))
    
    return result

@app.get("/api/v1/orders", response_model=List[schemas.OrderOut], tags=["Orders"])
def get_orders(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    orders = db.query(models.Order).filter(models.Order.user_id == current_user.id).all()
    
    return [schemas.OrderOut(
        id=o.id,
        ticker=o.ticker,
        type=o.type.value if hasattr(o.type, 'value') else str(o.type),
        quantity=o.quantity,
        executed_price=o.executed_price,
        total_amount=o.total_amount,
        timestamp=o.timestamp
    ) for o in orders]