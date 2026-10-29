import uuid
from sqlalchemy import Column, String, Integer, Text, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base
from pgvector.sqlalchemy import Vector


class TNChapter(Base):
    """A chapter from TN State Board Physics JSON files."""
    __tablename__ = "tn_chapters"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    board = Column(String(50), nullable=False, default="TN Board", index=True)
    student_class = Column(Integer, nullable=False, index=True)  # 9, 10, 11, 12
    chapter_number = Column(Integer, nullable=False)
    chapter_name = Column(String(500), nullable=False)
    learning_objectives = Column(JSON, nullable=True)  # list of strings
    revision_notes = Column(Text, nullable=True)
    keywords = Column(JSON, nullable=True)
    metadata_ = Column("metadata", JSON, nullable=True)

    topics = relationship("TNTopic", back_populates="chapter", cascade="all, delete-orphan")
    formulas = relationship("TNFormula", back_populates="chapter", cascade="all, delete-orphan")
    numericals = relationship("TNNumerical", back_populates="chapter", cascade="all, delete-orphan")
    questions = relationship("TNQuestion", back_populates="chapter", cascade="all, delete-orphan")
    lab_experiments = relationship("TNLabExperiment", back_populates="chapter", cascade="all, delete-orphan")
    tamil_glossary = relationship("TNTamilGlossary", back_populates="chapter", cascade="all, delete-orphan")


class TNTopic(Base):
    """A topic within a chapter."""
    __tablename__ = "tn_topics"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    topic_name = Column(String(500), nullable=False)

    chapter = relationship("TNChapter", back_populates="topics")
    subtopics = relationship("TNSubtopic", back_populates="topic", cascade="all, delete-orphan")


class TNSubtopic(Base):
    """A subtopic with textbook content — the core knowledge unit."""
    __tablename__ = "tn_subtopics"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    topic_id = Column(UUID(as_uuid=True), ForeignKey("tn_topics.id", ondelete="CASCADE"), nullable=False)
    subtopic_name = Column(String(500), nullable=False)
    definition = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    key_points = Column(Text, nullable=True)
    examples = Column(JSON, nullable=True)  # list of strings

    # Vector embedding for RAG (Gemini text-embedding-004 = 768 dims)
    embedding = Column(Vector(768), nullable=True)

    topic = relationship("TNTopic", back_populates="subtopics")


class TNFormula(Base):
    """A physics formula extracted from TN JSON."""
    __tablename__ = "tn_formulas"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    formula_name = Column(String(500), nullable=False)
    formula = Column(Text, nullable=False)
    variables = Column(JSON, nullable=True)   # list of strings
    units = Column(JSON, nullable=True)       # list of strings
    usage = Column(Text, nullable=True)

    chapter = relationship("TNChapter", back_populates="formulas")


class TNNumerical(Base):
    """A worked numerical problem from TN JSON."""
    __tablename__ = "tn_numericals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    difficulty = Column(String(20), nullable=True)
    given = Column(JSON, nullable=True)    # list of strings
    formula = Column(Text, nullable=True)
    solution = Column(Text, nullable=True)
    answer = Column(Text, nullable=True)

    chapter = relationship("TNChapter", back_populates="numericals")


class TNQuestion(Base):
    """Quiz / Question Bank questions from TN JSON."""
    __tablename__ = "tn_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    question_type = Column(String(50), nullable=True)   # MCQ, 1 mark, 2 mark, etc.
    question = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)   # list for MCQ
    answer = Column(Text, nullable=True)
    marks = Column(Integer, nullable=True)

    chapter = relationship("TNChapter", back_populates="questions")


class TNLabExperiment(Base):
    """Lab experiment descriptions from TN JSON."""
    __tablename__ = "tn_lab_experiments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    experiment_name = Column(String(500), nullable=False)
    aim = Column(Text, nullable=True)
    materials = Column(JSON, nullable=True)
    procedure = Column(Text, nullable=True)
    observation = Column(Text, nullable=True)
    result = Column(Text, nullable=True)

    chapter = relationship("TNChapter", back_populates="lab_experiments")


class TNTamilGlossary(Base):
    """Tamil translations and glossary from TN JSON."""
    __tablename__ = "tn_tamil_glossary"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(UUID(as_uuid=True), ForeignKey("tn_chapters.id", ondelete="CASCADE"), nullable=False)
    english_term = Column(String(500), nullable=False)
    tamil_term = Column(String(500), nullable=True)
    definition = Column(Text, nullable=True)

    chapter = relationship("TNChapter", back_populates="tamil_glossary")


class ContentEmbedding(Base):
    """Generic embedding store for RAG — covers subtopics, formulas, numericals."""
    __tablename__ = "content_embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_type = Column(String(50), nullable=False)   # subtopic | formula | numerical | lab
    source_id = Column(UUID(as_uuid=True), nullable=False)
    student_class = Column(Integer, nullable=False, index=True)
    chapter_number = Column(Integer, nullable=False)
    chapter_name = Column(String(500), nullable=False)
    topic_name = Column(String(500), nullable=True)
    subtopic_name = Column(String(500), nullable=True)
    text_chunk = Column(Text, nullable=False)
    embedding = Column(Vector(768), nullable=False)
