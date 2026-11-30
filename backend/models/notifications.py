import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    # Optional sender (student who completed work, etc.)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # Optional reference to an assignment/exam for deep-linking
    reference_id = Column(String, nullable=True)
    reference_type = Column(String, nullable=True)  # "assignment", "exam", "battle"
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String, default="system", nullable=False)  # "system", "battle", "exam", "reminder", "badge", "assignment_complete"
    link = Column(String, nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
