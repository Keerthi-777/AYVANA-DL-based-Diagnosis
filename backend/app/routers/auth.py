from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from datetime import datetime
from ..dependencies import get_db, get_current_user
from ..utils.security import get_password_hash, verify_password, create_access_token
from datetime import timedelta
from ..config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

@router.post("/signup", response_model=Token)
async def signup(user: UserCreate, db=Depends(get_db)):
    # Check if user exists
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = get_password_hash(user.password)
    result = await db.users.insert_one({
        "email": user.email,
        "hashed_password": hashed,
        "created_at": datetime.utcnow()
    })
    access_token = create_access_token(data={"sub": str(result.inserted_id)})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login", response_model=Token)
async def login(user: UserLogin, db=Depends(get_db)):
    db_user = await db.users.find_one({"email": user.email})
    if not db_user or not verify_password(user.password, db_user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    access_token = create_access_token(data={"sub": str(db_user["_id"])})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/logout")
async def logout(current_user=Depends(get_current_user)):
    # In a real app you might blacklist the token; here we just return success
    return {"success": True, "message": "Logged out"}

@router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    return {"success": True, "data": {"email": current_user["email"]}}