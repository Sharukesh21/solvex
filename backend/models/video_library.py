import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class ChapterVideo(Base):
    __tablename__ = "chapter_videos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chapter_id = Column(String, nullable=False, index=True)
    chapter_title = Column(String, nullable=False)
    video_title = Column(String, nullable=False)
    youtube_id = Column(String, nullable=False)
    duration_seconds = Column(Integer, default=600, nullable=False)
    language = Column(String, default="ta", nullable=False)  # "ta" (Tamil), "en" (English)
    class_level = Column(Integer, default=12, nullable=False)
    thumbnail_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
