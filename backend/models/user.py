import uuid
import enum
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
from backend.database import Base


class UserRole(str, enum.Enum):
    STUDENT = "student"
    TEACHER = "teacher"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True)
    full_name = Column(String)
    hashed_password = Column(String, nullable=True)  # Nullable — OAuth users have no password
    role = Column(Enum(UserRole), default=UserRole.STUDENT, nullable=False)

    # OAuth provider info
    oauth_provider = Column(String, nullable=True)   # "google" | "github" | "microsoft"
    oauth_id = Column(String, nullable=True)          # Provider's unique user ID

    # One-time onboarding & role lock
    is_onboarded = Column(Boolean, default=False, nullable=False)

    # Student specific
    board = Column(String, nullable=True)        # e.g. Tamil Nadu State Board
    student_class = Column(Integer, nullable=True)  # e.g. 9, 10, 11, 12

    xp = Column(Integer, default=0)
    level = Column(Integer, default=1)
    streak = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)
