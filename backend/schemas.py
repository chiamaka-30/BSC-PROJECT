from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import List, Optional
from datetime import datetime
from enum import Enum

class OrderTypeEnum(str, Enum):
    BUY = "BUY"
    SELL = "SELL"

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, description="Unique username")
    email: EmailStr = Field(..., description="Valid email address")
    password: str = Field(..., min_length=6, description="Password must be at least 6 characters")

class UserLogin(BaseModel):
    username: str
    password: str

class TradeRequest(BaseModel):
    ticker: str = Field(..., description="Stock ticker symbol (e.g., AAPL)")
    quantity: int = Field(..., gt=0, description="Number of shares to trade")
    trade_type: OrderTypeEnum

# Deposit/Withdraw Schemas
class DepositRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount to deposit")

class WithdrawRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount to withdraw")

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    transaction_type: str
    amount: float
    balance_after: float
    timestamp: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)

class StockResponse(BaseModel):
    ticker: str
    company_name: str
    sector: Optional[str] = None
    current_price: float
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class PortfolioOut(BaseModel):
    ticker: str
    quantity: int
    avg_price: float
    current_price: Optional[float] = 0.0
    total_value: Optional[float] = 0.0
    pnl: Optional[float] = 0.0

    model_config = ConfigDict(from_attributes=True)

class OrderOut(BaseModel):
    id: int
    ticker: str
    type: str
    quantity: int
    executed_price: float
    total_amount: float
    timestamp: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    cash_balance: float
    portfolios: Optional[List[PortfolioOut]] = []
    orders: Optional[List[OrderOut]] = []

    model_config = ConfigDict(from_attributes=True)