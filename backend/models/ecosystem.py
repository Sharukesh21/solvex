"""
Institutional, Examination, and Digital Twin Database Models
=============================================================
Supports:
  - Phase 10: Examination Ecosystem (Mock Exams, Questions, Submissions, Evaluation)
  - Phase 11 & 12: Teacher, Admin & Multi-tenancy (Schools, Classes, Assignments)
  - Phase 6: Student Digital Twin & Mastery Tracking (Persistent Concept Scores)
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, JSON, Enum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
import enum
from backend.database import Base


# ─────────────────────────────────────────────────────────────────────────────
# 1. Multi-Tenant Institution Models (Schools, Class Sections)
# ─────────────────────────────────────────────────────────────────────────────
class School(Base):
    __tablename__ = "schools"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, unique=True)
    board = Column(String(50), default="TN_BOARD")  # TN_BOARD, CBSE
    city = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    classes = relationship("SchoolClass", back_populates="school", cascade="all, delete-orphan")


class SchoolClass(Base):
    __tablename__ = "school_classes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    school_id = Column(UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    grade = Column(Integer, nullable=False)  # 6, 7, 8, 9, 10, 11, 12
    section = Column(String(10), default="A")  # A, B, C
    teacher_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    school = relationship("School", back_populates="classes")
    assignments = relationship("Assignment", back_populates="school_class", cascade="all, delete-orphan")


# ─────────────────────────────────────────────────────────────────────────────
# 2. Examination Ecosystem (TN State Board Simulation)
# ─────────────────────────────────────────────────────────────────────────────
class ExamPattern(str, enum.Enum):
    TN_BOARD_FULL = "TN_BOARD_FULL"       # Part I: 15x1M, Part II: 6x2M, Part III: 6x3M, Part IV: 5x5M
    UNIT_TEST = "UNIT_TEST"               # 25 or 50 Marks Class Unit Assessment
    CUSTOM = "CUSTOM"


class ExamPaper(Base):
    __tablename__ = "exam_papers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    student_class = Column(Integer, nullable=False)  # 6 to 12
    pattern = Column(String(50), default=ExamPattern.TN_BOARD_FULL.value)
    duration_minutes = Column(Integer, default=180)  # Standard 3 hours for board exams
    total_marks = Column(Integer, default=70)         # 70 Theory marks for TN Board Physics
    sections_json = Column(JSON, nullable=False)     # Detailed breakdown of Parts I-IV with questions
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    submissions = relationship("ExamSubmission", back_populates="exam_paper", cascade="all, delete-orphan")


class ExamSubmission(Base):
    __tablename__ = "exam_submissions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    exam_paper_id = Column(UUID(as_uuid=True), ForeignKey("exam_papers.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    answers_json = Column(JSON, nullable=False)       # Student written/typed answers per question
    marks_obtained = Column(Float, default=0.0)
    evaluated = Column(Boolean, default=False)
    ai_evaluation_report = Column(JSON, nullable=True) # Detailed AI step-by-step scoring breakdown
    submitted_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    exam_paper = relationship("ExamPaper", back_populates="submissions")


# ─────────────────────────────────────────────────────────────────────────────
# 3. Teacher Ecosystem (Worksheets, Assignments)
# ─────────────────────────────────────────────────────────────────────────────
class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    chapter_name = Column(String(255), nullable=False)
    class_id = Column(UUID(as_uuid=True), ForeignKey("school_classes.id", ondelete="CASCADE"), nullable=True)
    teacher_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    student_class = Column(Integer, nullable=True)   # direct grade number (6-12) for easy lookup
    instructions = Column(Text, nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    questions_json = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    school_class = relationship("SchoolClass", back_populates="assignments")


# ─────────────────────────────────────────────────────────────────────────────
# 4. Student Digital Twin & Persistent Mastery
# ─────────────────────────────────────────────────────────────────────────────
class StudentDigitalTwin(Base):
    __tablename__ = "student_digital_twins"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    learning_velocity = Column(Float, default=1.0)       # Multiplier on retention speed
    current_difficulty = Column(String(20), default="Medium")
    overall_readiness_score = Column(Integer, default=50) # 0 to 100
    retention_decay_rate = Column(Float, default=0.1)
    weak_chapters = Column(JSON, default=list)            # List of weak chapter strings
    mastery_map = Column(JSON, default=dict)             # {"Chapter": 85.5}
    misconception_history = Column(JSON, default=list)    # Log of diagnosed misconceptions
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
