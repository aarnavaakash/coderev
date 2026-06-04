from sqlalchemy.orm import Session
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from typing import Optional
from app.repositories.user_repo import user_repo
from app.schemas.user import UserCreate, UserLogin
from app.models.user import User
from app.core import security
from app.database.session import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

class AuthService:
    @staticmethod
    def register(db: Session, user_in: UserCreate) -> User:
        # Check if username or email already exists
        if user_repo.get_by_username(db, user_in.username):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        if user_repo.get_by_email(db, user_in.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        return user_repo.create(db, user_in)

    @staticmethod
    def login(db: Session, credentials: UserLogin) -> dict:
        # Authenticate by username or email
        user = user_repo.get_by_email(db, credentials.username_or_email)
        if not user:
            user = user_repo.get_by_username(db, credentials.username_or_email)
            
        if not user or not security.verify_password(credentials.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username/email or password"
            )
        
        access_token = security.create_access_token(user.id)
        refresh_token = security.create_refresh_token(user.id)
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }

    @staticmethod
    def refresh(db: Session, refresh_token: str) -> dict:
        user_id = security.decode_token(refresh_token)
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token"
            )
        user = user_repo.get_by_id(db, int(user_id))
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        # Issue new access token and a new refresh token (for security rotation)
        new_access_token = security.create_access_token(user.id)
        new_refresh_token = security.create_refresh_token(user.id)
        return {
            "access_token": new_access_token,
            "refresh_token": new_refresh_token,
            "token_type": "bearer"
        }

    @classmethod
    def get_current_user(cls, token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated"
            )
        user_id = security.decode_token(token)
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials"
            )
        user = user_repo.get_by_id(db, int(user_id))
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        return user

auth_service = AuthService()
