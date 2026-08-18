from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
from datetime import datetime
from enum import Enum

class OrderTypeEnum(str, Enum):
    BUY = "BUY"
    SELL = "SELL"

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str
    password: str = Field(..., min_length=4)

class UserLogin(BaseModel):
    username: str
    password: str

class TradeRequest(BaseModel):
    ticker: str
    quantity: int = Field(..., gt=0)
    trade_type: OrderTypeEnum

class StockResponse(BaseModel):
    ticker: str
    company_name: str
    current_price: float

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