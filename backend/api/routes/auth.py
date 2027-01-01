import logging
import os
import secrets
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

logger = logging.getLogger(__name__)
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.user import User, UserRole
from backend.schemas.user import UserCreate, UserResponse, Token, OnboardingRequest
from backend.auth.security import verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from backend.api.deps import get_current_user
from backend.services.user_service import UserService
from backend.core.limiter import limiter

router = APIRouter()


def _set_auth_cookies(response: Response, access_token: str) -> None:
    is_prod = os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging")
    samesite = "none" if is_prod else "lax"
    max_age = ACCESS_TOKEN_EXPIRE_MINUTES * 60
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=is_prod,
        samesite=samesite,
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key="csrf_token",
        value=secrets.token_urlsafe(32),
        httponly=False,
        secure=is_prod,
        samesite=samesite,
        max_age=max_age,
        path="/",
    )


@router.post("/logout")
def logout(request: Request, response: Response):
    from backend.auth.security import revoke_token
    auth_header = request.headers.get("Authorization", "")
    bearer = auth_header[7:] if auth_header.startswith("Bearer ") else ""
    token = bearer or request.cookies.get("access_token") or ""
    if token:
        revoke_token(token)
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("csrf_token", path="/")
    return {"status": "logged_out"}


@router.post("/register")
@limiter.limit("5/minute")
def register(request: Request, response: Response, user_in: UserCreate, db: Session = Depends(get_db)):
    user = UserService.create_user(db, user_in)
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=str(user.id), expires_delta=access_token_expires
    )
    _set_auth_cookies(response, access_token)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "username": user.username,
            "full_name": user.full_name,
            "role": user.role.value if hasattr(user.role, 'value') else str(user.role),
            "student_class": user.student_class,
            "is_onboarded": user.is_onboarded,
        }
    }

from typing import Optional
from pydantic import BaseModel, Field


class LoginJsonRequest(BaseModel):
    identifier: Optional[str] = Field(default=None, max_length=254)
    username_or_email: Optional[str] = Field(default=None, max_length=254)
    email: Optional[str] = Field(default=None, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


@router.post("/login-json")
@limiter.limit("15/minute")
def login_json(request: Request, response: Response, body: LoginJsonRequest, db: Session = Depends(get_db)):
    """JSON credentials login supporting email or username."""
    identifier = (body.identifier or body.username_or_email or body.email or "").strip()
    password = body.password

    if not identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username/Email and password are required",
        )

    user = UserService.get_user_by_identifier(db, identifier)
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account",
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=str(user.id), expires_delta=access_token_expires
    )
    _set_auth_cookies(response, access_token)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "username": user.username,
            "full_name": user.full_name,
            "role": user.role.value if hasattr(user.role, 'value') else str(user.role),
            "student_class": user.student_class,
            "is_onboarded": user.is_onboarded,
        }
    }

@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
def login(request: Request, db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    """Login endpoint — rate limited to 5 attempts per minute per IP (brute-force protection)."""
    try:
        user = UserService.get_user_by_email(db, form_data.username)  # OAuth2 form sends email as username
        if not user or not verify_password(form_data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        elif not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user account")

        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            subject=str(user.id), expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {type(e).__name__}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Authentication service error. Please try again.")

@router.get("/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/onboarding", response_model=UserResponse)
def complete_onboarding(
    data: OnboardingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    One-time onboarding and role lock.
    Allows user to set their name and choose student/teacher role once.
    Once completed, is_onboarded becomes True and role changes are permanently locked.
    """
    if current_user.is_onboarded:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your profile and role have already been locked. Role changes are prohibited.",
        )

    # Public onboarding only allows STUDENT role; TEACHER requires admin approval
    if data.role != UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Self-assignment of privileged roles is not permitted. Teacher accounts require admin approval.",
        )

    cleaned_name = data.full_name.strip()
    if not cleaned_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Full name cannot be empty.",
        )

    current_user.full_name = cleaned_name
    current_user.role = data.role
    if data.role == UserRole.STUDENT:
        current_user.student_class = data.student_class or 10
        current_user.board = "Tamil Nadu State Board"
    else:
        current_user.student_class = None

    current_user.is_onboarded = True
    db.commit()
    db.refresh(current_user)
    return current_user
