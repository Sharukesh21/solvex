import uuid
import secrets
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.user_profile import UserProfile, PasswordResetToken
from backend.auth.security import get_password_hash, verify_password

router = APIRouter(prefix="/profile", tags=["User Profile & Settings"])


class ProfileUpdate(BaseModel):
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    preferred_language: Optional[str] = None
    target_exam: Optional[str] = None
    daily_goal_minutes: Optional[str] = None
    notifications_enabled: Optional[bool] = None
    email_digest_enabled: Optional[bool] = None
    full_name: Optional[str] = None


class PasswordChange(BaseModel):
    old_password: str
    new_password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.get("/me")
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    # Dynamic computation for Level, XP, and Day Streak (especially for Faculty / Students based on real activity)
    calculated_xp = current_user.xp or 0
    calculated_streak = current_user.streak or 0

    if current_user.role in ["teacher", "admin"]:
        from backend.models.ecosystem import Assignment
        from backend.models.chat_history import ChatSession
        
        # Count real pedagogical contributions: dispatched assignments, created exams/worksheets, sessions
        assignments_count = db.query(Assignment).filter(Assignment.teacher_id == current_user.id).count()
        sessions_count = db.query(ChatSession).filter(ChatSession.user_id == current_user.id).count()
        
        # 150 XP per dispatched assignment, 50 XP per AI chat session
        faculty_activity_xp = (assignments_count * 150) + (sessions_count * 50)
        calculated_xp = max(calculated_xp, faculty_activity_xp)
        if calculated_xp == 0:
            calculated_xp = 120 # Base welcome faculty points for active onboarding

        # Day streak: calculate active days or floor to 1 if active today
        if calculated_streak == 0 and (assignments_count > 0 or sessions_count > 0 or current_user.is_active):
            calculated_streak = 1
    else:
        # For students: ensure at least active streak if user logged in & active
        if calculated_streak == 0 and current_user.is_active:
            calculated_streak = 1

    # Formula: Level = 1 + floor(XP / 200)
    calculated_level = max(1, 1 + (calculated_xp // 200))

    # Sync back to user model if changed
    if current_user.xp != calculated_xp or current_user.level != calculated_level or current_user.streak != calculated_streak:
        current_user.xp = calculated_xp
        current_user.level = calculated_level
        current_user.streak = calculated_streak
        db.commit()

    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "board": current_user.board,
        "student_class": current_user.student_class,
        "xp": calculated_xp,
        "level": calculated_level,
        "streak": calculated_streak,
        "bio": profile.bio,
        "avatar_url": profile.avatar_url,
        "preferred_language": profile.preferred_language,
        "target_exam": profile.target_exam,
        "daily_goal_minutes": profile.daily_goal_minutes,
        "notifications_enabled": profile.notifications_enabled,
        "email_digest_enabled": profile.email_digest_enabled,
    }


@router.patch("/me")
def update_my_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    if payload.full_name is not None:
        current_user.full_name = payload.full_name

    for field in ["bio", "avatar_url", "preferred_language", "target_exam", "daily_goal_minutes", "notifications_enabled", "email_digest_enabled"]:
        val = getattr(payload, field, None)
        if val is not None:
            setattr(profile, field, val)

    db.commit()
    return {"status": "success", "message": "Profile updated successfully"}


@router.post("/change-password")
def change_password(
    payload: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.hashed_password:
        raise HTTPException(status_code=400, detail="Account uses OAuth login. Set a password first.")

    if not verify_password(payload.old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")

    current_user.hashed_password = get_password_hash(payload.new_password)
    db.commit()
    return {"status": "success", "message": "Password changed successfully"}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        return {"status": "success", "message": "If this email exists, a reset token has been generated."}

    token = secrets.token_urlsafe(32)
    reset = PasswordResetToken(
        user_id=user.id,
        token_hash=token,
        expires_at=datetime.utcnow() + timedelta(hours=2)
    )
    db.add(reset)
    db.commit()

    return {
        "status": "success",
        "message": "Password reset token created successfully",
        "reset_token": token
    }


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    record = db.query(PasswordResetToken).filter(
        PasswordResetToken.token_hash == payload.token,
        PasswordResetToken.is_used == False,
        PasswordResetToken.expires_at > datetime.utcnow()
    ).first()

    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.hashed_password = get_password_hash(payload.new_password)
    record.is_used = True
    db.commit()
    return {"status": "success", "message": "Password reset successfully. You can now login."}
