import jwt
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, OAuth2PasswordRequestForm
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter()

# Security configuration
SECRET_KEY = "SUPER_SECRET_BSC_DEFENSE_KEY_CHANGE_IN_PROD"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
    db: Session = Depends(get_db)
) -> models.User:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials"
            )
        
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )

# REGISTER ENDPOINT
@router.post("/register", response_model=schemas.UserOut)
def register(user_in: schemas.UserRegister, db: Session = Depends(get_db)):
    # Check if user exists
    existing = db.query(models.User).filter(
        (models.User.username == user_in.username) | (models.User.email == user_in.email)
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )
    
    # Create new user
    new_user = models.User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        cash_balance=100000.00
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Return user data
    return schemas.UserOut(
        id=new_user.id,
        username=new_user.username,
        email=new_user.email,
        cash_balance=new_user.cash_balance,
        portfolios=[],
        orders=[]
    )

# LOGIN ENDPOINT
@router.post("/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    # Find user
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    
    # Verify password
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token = create_access_token(
        data={"user_id": user.id, "username": user.username}
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

# CURRENT USER ENDPOINT
@router.get("/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Get user's portfolios with current prices
    portfolios = db.query(models.Portfolio).filter(models.Portfolio.user_id == current_user.id).all()
    
    # Get user's orders
    orders = db.query(models.Order).filter(models.Order.user_id == current_user.id).all()
    
    # Calculate portfolio values with current prices
    portfolio_out = []
    for p in portfolios:
        stock = db.query(models.Stock).filter(models.Stock.ticker == p.ticker).first()
        current_price = stock.current_price if stock else p.avg_price
        total_value = current_price * p.quantity
        pnl = total_value - (p.avg_price * p.quantity)
        
        portfolio_out.append(schemas.PortfolioOut(
            ticker=p.ticker,
            quantity=p.quantity,
            avg_price=p.avg_price,
            current_price=current_price,
            total_value=total_value,
            pnl=pnl
        ))
    
    # Format orders
    orders_out = [schemas.OrderOut(
        id=o.id,
        ticker=o.ticker,
        type=o.type.value if hasattr(o.type, 'value') else str(o.type),
        quantity=o.quantity,
        executed_price=o.executed_price,
        total_amount=o.total_amount,
        timestamp=o.timestamp
    ) for o in orders]
    
    return schemas.UserOut(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        cash_balance=current_user.cash_balance,
        portfolios=portfolio_out,
        orders=orders_out
    )