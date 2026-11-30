"""
Study Models — SOLVEX
======================
FIX: Removed the duplicate QuizAttempt class that conflicted with
tracking.py. The canonical QuizAttempt lives in tracking.py.

This module contains:
  - StudySession: tracks a learning session start/end time and duration
  - QuizAttempt: REMOVED (see backend/models/tracking.py)
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subject = Column(String(100), nullable=True)
    chapter_name = Column(String(255), nullable=True)   # optional: which chapter studied
    mode = Column(String(50), nullable=True)             # learn | revision | lab | quiz …
    start_time = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    end_time = Column(DateTime(timezone=True), nullable=True)
    duration_minutes = Column(Integer, nullable=True)

    __table_args__ = (
        Index("ix_study_sessions_user_start", "user_id", "start_time"),
    )
