"""
Study Routes — SOLVEX
=====================
FIX: Standardized authentication dependency to use `backend.api.deps.get_current_user`
(returns User ORM instance consistently, matching analytics/chat/auth routes).

FIX: Sanitized error responses instead of leaking internal DB exception details.

FIX: Upgraded deprecated datetime.utcnow() to timezone-aware UTC.
"""

import logging
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, UUID4, ConfigDict

from backend.database import get_db
from backend.models.study import StudySession
from backend.models.user import User
from backend.api.deps import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


class StartSessionRequest(BaseModel):
    subject: Optional[str] = "Physics"
    chapter_name: Optional[str] = None
    mode: Optional[str] = "learn"


class StartSessionResponse(BaseModel):
    session_id: UUID4


class EndSessionResponse(BaseModel):
    duration_minutes: int


class StudySessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID4
    subject: Optional[str]
    chapter_name: Optional[str]
    mode: Optional[str]
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    duration_minutes: Optional[int]


@router.post("/start", response_model=StartSessionResponse)
async def start_session(
    request: StartSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        new_session = StudySession(
            user_id=current_user.id,
            subject=request.subject,
            chapter_name=request.chapter_name,
            mode=request.mode,
            start_time=datetime.now(timezone.utc),
        )
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        return {"session_id": new_session.id}
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to start study session for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not initiate study session."
        )


@router.post("/end/{session_id}", response_model=EndSessionResponse)
async def end_session(
    session_id: UUID4,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        study_session = db.query(StudySession).filter(
            StudySession.id == session_id,
            StudySession.user_id == current_user.id,
        ).first()

        if not study_session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

        if study_session.end_time:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session already ended")

        end_time = datetime.now(timezone.utc)
        # Handle naive or aware start_time compatibility
        st = study_session.start_time
        if st and st.tzinfo is None:
            st = st.replace(tzinfo=timezone.utc)
        
        duration = max(1, int((end_time - (st or end_time)).total_seconds() / 60))

        study_session.end_time = end_time
        study_session.duration_minutes = duration

        db.commit()
        db.refresh(study_session)

        return {"duration_minutes": duration}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to end session {session_id} for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not end study session."
        )


@router.get("/history", response_model=List[StudySessionOut])
async def get_session_history(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve recent study sessions for the authenticated user."""
    sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id)
        .order_by(StudySession.start_time.desc())
        .limit(min(limit, 100))
        .all()
    )
    return sessions
