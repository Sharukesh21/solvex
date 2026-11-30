import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class PlayerRating(Base):
    __tablename__ = "player_ratings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    elo = Column(Integer, default=1200, nullable=False, index=True)
    wins = Column(Integer, default=0, nullable=False)
    losses = Column(Integer, default=0, nullable=False)
    draws = Column(Integer, default=0, nullable=False)
    rank_tier = Column(String, default="Bronze", nullable=False)  # Bronze, Silver, Gold, Platinum, Diamond, Master
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class Badge(Base):
    __tablename__ = "badges"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    badge_key = Column(String, nullable=False, index=True)  # e.g., "first_blood", "physics_master", "streak_7"
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    icon_name = Column(String, default="Award", nullable=False)
    unlocked_at = Column(DateTime, default=datetime.utcnow, nullable=False)
