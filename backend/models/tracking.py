"""
Tracking Models — SOLVEX
=========================
Canonical tracking models for lab sessions and quiz attempts.

FIX: Removed duplicate QuizAttempt from study.py (this is now the
single authoritative definition).

FIX: Corrected chapter_id FK from non-existent "chapters.id" to the
correct "tn_chapters.id" (PostgreSQL table name used by TNChapter model).

FIX: Added ondelete="CASCADE" to LabSession.user_id FK to prevent orphan
records on user deletion.

FIX: Replaced deprecated datetime.utcnow with timezone-aware defaults.
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean, Float, Index, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from backend.database import Base


class LabSession(Base):
    __tablename__ = "lab_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),  # FIX: added CASCADE
        nullable=False,
        index=True,
    )
    experiment_name = Column(String(200), nullable=False)
    experiment_type = Column(String(100), nullable=True)    # e.g. "ohms_law", "projectile"
    time_spent_seconds = Column(Integer, default=0)
    mistakes_count = Column(Integer, default=0)
    score = Column(Float, default=0.0)
    completed = Column(Boolean, default=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    # Store dynamic lab events or snapshot of state (JSON for SQLite/Postgres cross-dialect compatibility)
    event_log = Column(JSONB().with_variant(JSON(), "sqlite"), nullable=True)

    __table_args__ = (
        Index("ix_lab_sessions_user_created", "user_id", "created_at"),
    )


class QuizAttempt(Base):
    """
    Canonical QuizAttempt model.
    chapter_id references tn_chapters.id (the TN physics content chapter table).
    """
    __tablename__ = "quiz_attempts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # FIX: corrected FK from broken "chapters.id" to the actual table "tn_chapters.id"
    chapter_id = Column(
        UUID(as_uuid=True),
        ForeignKey("tn_chapters.id", ondelete="SET NULL"),
        nullable=True,
    )
    chapter_name = Column(String(255), nullable=True)   # denormalized for reporting
    student_class = Column(Integer, nullable=True)       # 6-12
    difficulty = Column(String(50), nullable=True)       # Easy | Medium | Hard
    score = Column(Integer, default=0)
    total_questions = Column(Integer, default=0)
    accuracy = Column(Float, nullable=True)              # score / total_questions
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        Index("ix_quiz_attempts_user_created", "user_id", "created_at"),
    )
