from motor.motor_asyncio import AsyncIOMotorClient
from .config import settings
from .utils.security import decode_access_token
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# MongoDB client – removed tlsCAFile (no SSL for local)
client = AsyncIOMotorClient(settings.mongodb_uri)
db = client[settings.mongodb_db]

async def get_db():
    return db

async def get_current_user(token: str = Depends(oauth2_scheme), db = Depends(get_db)):
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = payload.get("sub")
    try:
        from bson.objectid import ObjectId
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        user = None
    if user is None:
        user = await db.users.find_one({"_id": user_id})
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

async def get_optional_current_user(token: str = Depends(OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)), db = Depends(get_db)):
    if not token:
        return None
    payload = decode_access_token(token)
    if payload is None:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    try:
        from bson.objectid import ObjectId
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        user = None
    if user is None:
        user = await db.users.find_one({"_id": user_id})
    return user