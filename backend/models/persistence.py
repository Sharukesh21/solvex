"""PostgreSQL Persistence Models for Student Memory, Chat Feedback, and Sandbox Puzzles."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, JSON, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class StudentMemory(Base):
    __tablename__ = "student_memories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    preferred_language = Column(String(20), default="english", nullable=False)
    learning_style = Column(String(50), default="step_by_step", nullable=False)
    weak_topics = Column(JSON, default=list, nullable=False)
    notes = Column(Text, default="", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class ChatFeedback(Base):
    __tablename__ = "chat_feedback"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    session_id = Column(String(128), nullable=True)
    rating = Column(String(16), nullable=False)
    comment = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class SandboxPuzzle(Base):
    __tablename__ = "sandbox_puzzles"

    id = Column(String(64), primary_key=True)
    title = Column(String(255), nullable=False)
    author = Column(String(128), nullable=False)
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    apparatus = Column(String(128), nullable=False)
    components = Column(JSON, default=list, nullable=False)
    target_condition = Column(Text, default="Find the balance condition.", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
