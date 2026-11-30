import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Integer, DateTime, Date, ForeignKey, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class StudyPlan(Base):
    __tablename__ = "study_plans"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String, nullable=False)
    target_exam = Column(String, nullable=False)  # "TN_BOARD_12", "NEET_2027", "JEE_MAIN"
    start_date = Column(Date, default=date.today, nullable=False)
    end_date = Column(Date, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class StudyPlanTask(Base):
    __tablename__ = "study_plan_tasks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plan_id = Column(UUID(as_uuid=True), ForeignKey("study_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    day_number = Column(Integer, nullable=False)
    chapter_name = Column(String, nullable=False)
    topic_description = Column(Text, nullable=False)
    estimated_minutes = Column(Integer, default=45, nullable=False)
    task_type = Column(String, default="study", nullable=False)  # "study", "mcq_practice", "revision", "lab"
    is_completed = Column(Boolean, default=False, nullable=False)
    completed_at = Column(DateTime, nullable=True)
