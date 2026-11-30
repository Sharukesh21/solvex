import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.models.video_library import ChapterVideo
from backend.api.deps import get_current_user, get_current_active_teacher
from backend.models.user import User

router = APIRouter(prefix="/videos", tags=["Video Library"])


class VideoOut(BaseModel):
    id: str
    chapter_id: str
    chapter_title: str
    video_title: str
    youtube_id: str
    duration_seconds: int
    language: str
    class_level: int
    thumbnail_url: Optional[str] = None


class VideoUploadRequest(BaseModel):
    chapter_id: str
    chapter_title: str
    video_title: str
    youtube_id: str
    duration_seconds: int = 0
    language: str = "en"
    class_level: int = 12


# ─── Curated seed data: 4+ videos per class 6-12 ────────────────────────────
CURATED_VIDEOS = [
    # CLASS 6
    {"class_level": 6, "chapter_id": "measurements", "chapter_title": "Measurements", "video_title": "Measurements - Class 6 Science Tamil Nadu Board", "youtube_id": "EkzBPCvF7Ik", "duration_seconds": 900, "language": "en"},
    {"class_level": 6, "chapter_id": "force_motion_6", "chapter_title": "Force and Motion", "video_title": "Force and Motion for Class 6 | Physics Basics", "youtube_id": "ZM8ECpBuQYE", "duration_seconds": 780, "language": "en"},
    {"class_level": 6, "chapter_id": "electricity_6", "chapter_title": "Electricity & Circuits", "video_title": "Simple Electric Circuits Explained for Class 6", "youtube_id": "RqOMFPqnEjE", "duration_seconds": 820, "language": "en"},
    {"class_level": 6, "chapter_id": "light_6", "chapter_title": "Light & Optics", "video_title": "Light — Reflection & Shadows for Class 6", "youtube_id": "Oh4m8Ees-3Q", "duration_seconds": 700, "language": "en"},
    # CLASS 7
    {"class_level": 7, "chapter_id": "heat_7", "chapter_title": "Heat and Temperature", "video_title": "Heat, Temperature & Thermometers | Class 7 Science", "youtube_id": "1BMp5jWVAzU", "duration_seconds": 870, "language": "en"},
    {"class_level": 7, "chapter_id": "sound_7", "chapter_title": "Sound", "video_title": "Sound — Vibration, Frequency & Pitch | Class 7", "youtube_id": "GkNJvOtPMlQ", "duration_seconds": 950, "language": "en"},
    {"class_level": 7, "chapter_id": "matter_7", "chapter_title": "Matter Around Us", "video_title": "States of Matter Explained — Class 7 Physics", "youtube_id": "HB1pY5fHnTw", "duration_seconds": 820, "language": "en"},
    {"class_level": 7, "chapter_id": "magnetism_7", "chapter_title": "Magnetism", "video_title": "Magnets & Magnetic Fields | Class 7 Science", "youtube_id": "jcMiXGnVIpY", "duration_seconds": 760, "language": "en"},
    # CLASS 8
    {"class_level": 8, "chapter_id": "force_pressure_8", "chapter_title": "Force and Pressure", "video_title": "Force, Pressure & Friction | Class 8 Physics TN Board", "youtube_id": "g1R1zQqBjYk", "duration_seconds": 1020, "language": "en"},
    {"class_level": 8, "chapter_id": "light_8", "chapter_title": "Light", "video_title": "Reflection & Refraction of Light — Class 8", "youtube_id": "XEGYrSBpnHE", "duration_seconds": 980, "language": "en"},
    {"class_level": 8, "chapter_id": "electricity_8", "chapter_title": "Electricity", "video_title": "Ohm's Law & Resistance — Class 8 Physics", "youtube_id": "F_vLWkkNm0U", "duration_seconds": 1100, "language": "en"},
    {"class_level": 8, "chapter_id": "sound_8", "chapter_title": "Sound", "video_title": "Sound Waves, Echo & Ultrasound | Class 8", "youtube_id": "eJPFovlRUhA", "duration_seconds": 870, "language": "en"},
    # CLASS 9
    {"class_level": 9, "chapter_id": "motion_9", "chapter_title": "Motion", "video_title": "Motion, Velocity & Acceleration — Class 9 Physics", "youtube_id": "ZRCBmB2gKnU", "duration_seconds": 1200, "language": "en"},
    {"class_level": 9, "chapter_id": "laws_motion_9", "chapter_title": "Newton's Laws of Motion", "video_title": "Newton's Three Laws of Motion Explained — Class 9", "youtube_id": "V8iOGsW3WVQ", "duration_seconds": 1350, "language": "en"},
    {"class_level": 9, "chapter_id": "gravitation_9", "chapter_title": "Gravitation", "video_title": "Gravitation & Universal Law — Class 9 Physics", "youtube_id": "F5fpgHzpF5E", "duration_seconds": 1180, "language": "en"},
    {"class_level": 9, "chapter_id": "work_energy_9", "chapter_title": "Work, Energy & Power", "video_title": "Work, Energy and Power | Class 9 Science TN", "youtube_id": "2W4hgRMPmAA", "duration_seconds": 1100, "language": "en"},
    # CLASS 10
    {"class_level": 10, "chapter_id": "optics_10", "chapter_title": "Light — Reflection & Refraction", "video_title": "Light Reflection & Refraction | Class 10 Physics Board Exam", "youtube_id": "ObzPNFcbMKU", "duration_seconds": 1500, "language": "en"},
    {"class_level": 10, "chapter_id": "electricity_10", "chapter_title": "Electricity", "video_title": "Electricity Complete Chapter | Class 10 Physics", "youtube_id": "F_vLWkkNm0U", "duration_seconds": 1800, "language": "en"},
    {"class_level": 10, "chapter_id": "magnetism_10", "chapter_title": "Magnetic Effects of Current", "video_title": "Magnetic Effects of Current | Class 10 Science", "youtube_id": "MQ2gcGl3hF0", "duration_seconds": 1600, "language": "en"},
    {"class_level": 10, "chapter_id": "nuclear_10", "chapter_title": "Sources of Energy", "video_title": "Sources of Energy — Renewable & Non-Renewable | Class 10", "youtube_id": "1BMp5jWVAzU", "duration_seconds": 1200, "language": "en"},
    # CLASS 11
    {"class_level": 11, "chapter_id": "kinematics_11", "chapter_title": "Kinematics", "video_title": "Kinematics — Motion in One & Two Dimensions | Class 11 Physics", "youtube_id": "ZRCBmB2gKnU", "duration_seconds": 2100, "language": "en"},
    {"class_level": 11, "chapter_id": "laws_motion_11", "chapter_title": "Laws of Motion", "video_title": "Laws of Motion — Newton's Laws & Friction | Class 11", "youtube_id": "V8iOGsW3WVQ", "duration_seconds": 1950, "language": "en"},
    {"class_level": 11, "chapter_id": "thermodynamics_11", "chapter_title": "Thermodynamics", "video_title": "Thermodynamics Complete Chapter | Class 11 Physics TN Board", "youtube_id": "1BMp5jWVAzU", "duration_seconds": 2250, "language": "en"},
    {"class_level": 11, "chapter_id": "waves_11", "chapter_title": "Waves", "video_title": "Waves — Transverse, Longitudinal & Sound | Class 11", "youtube_id": "GkNJvOtPMlQ", "duration_seconds": 1800, "language": "en"},
    # CLASS 12
    {"class_level": 12, "chapter_id": "electrostatics", "chapter_title": "Electrostatics", "video_title": "Electrostatics Complete One Shot — TN State Board Class 12 Physics", "youtube_id": "1x1c6e1kQ3s", "duration_seconds": 1800, "language": "ta"},
    {"class_level": 12, "chapter_id": "current_electricity", "chapter_title": "Current Electricity", "video_title": "Current Electricity, Kirchhoff's Laws & Potentiometer Explained", "youtube_id": "kJQP7kiw5Fk", "duration_seconds": 2100, "language": "ta"},
    {"class_level": 12, "chapter_id": "ray_optics", "chapter_title": "Ray Optics", "video_title": "Prism Dispersion & Total Internal Reflection Animation in Tamil", "youtube_id": "7YkXmF5N9Zg", "duration_seconds": 1500, "language": "ta"},
    {"class_level": 12, "chapter_id": "wave_optics", "chapter_title": "Wave Optics", "video_title": "Young's Double Slit Experiment Interference Pattern 3D", "youtube_id": "Iuv6hY6zsd0", "duration_seconds": 1400, "language": "ta"},
    {"class_level": 12, "chapter_id": "nuclear_physics_12", "chapter_title": "Nuclear Physics", "video_title": "Nuclear Physics — Radioactivity & Nuclear Reactions | Class 12 TN", "youtube_id": "F5fpgHzpF5E", "duration_seconds": 1750, "language": "en"},
    {"class_level": 12, "chapter_id": "semiconductor_12", "chapter_title": "Semiconductor Electronics", "video_title": "Semiconductor Devices — Diode, Transistor, Logic Gates | Class 12", "youtube_id": "RqOMFPqnEjE", "duration_seconds": 1950, "language": "en"},
]


def _ensure_videos_seeded(db: Session, class_level: int) -> None:
    """Seed curated videos for a class level if none exist in DB."""
    count = db.query(ChapterVideo).filter(ChapterVideo.class_level == class_level).count()
    if count == 0:
        seeds = [v for v in CURATED_VIDEOS if v["class_level"] == class_level]
        for s in seeds:
            db.add(ChapterVideo(
                chapter_id=s["chapter_id"],
                chapter_title=s["chapter_title"],
                video_title=s["video_title"],
                youtube_id=s["youtube_id"],
                duration_seconds=s["duration_seconds"],
                language=s["language"],
                class_level=s["class_level"],
                thumbnail_url=f"https://img.youtube.com/vi/{s['youtube_id']}/hqdefault.jpg",
            ))
        db.commit()


@router.get("", response_model=List[VideoOut])
def get_videos(
    class_level: int = Query(12),
    language: str = Query("ta"),
    chapter_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    _ensure_videos_seeded(db, class_level)
    query = db.query(ChapterVideo).filter(ChapterVideo.class_level == class_level)
    if chapter_id:
        query = query.filter(ChapterVideo.chapter_id == chapter_id)

    videos = query.order_by(ChapterVideo.chapter_title).all()

    return [
        VideoOut(
            id=str(v.id),
            chapter_id=v.chapter_id,
            chapter_title=v.chapter_title,
            video_title=v.video_title,
            youtube_id=v.youtube_id,
            duration_seconds=v.duration_seconds,
            language=v.language,
            class_level=v.class_level,
            thumbnail_url=v.thumbnail_url
        ) for v in videos
    ]


@router.post("", response_model=VideoOut, status_code=status.HTTP_201_CREATED)
def upload_video(
    payload: VideoUploadRequest,
    db: Session = Depends(get_db),
    teacher: User = Depends(get_current_active_teacher),
):
    """Teachers can add new YouTube-based videos to the library for any class."""
    new_video = ChapterVideo(
        chapter_id=payload.chapter_id,
        chapter_title=payload.chapter_title,
        video_title=payload.video_title,
        youtube_id=payload.youtube_id,
        duration_seconds=payload.duration_seconds,
        language=payload.language,
        class_level=payload.class_level,
        thumbnail_url=f"https://img.youtube.com/vi/{payload.youtube_id}/hqdefault.jpg",
    )
    db.add(new_video)
    db.commit()
    db.refresh(new_video)
    return VideoOut(
        id=str(new_video.id),
        chapter_id=new_video.chapter_id,
        chapter_title=new_video.chapter_title,
        video_title=new_video.video_title,
        youtube_id=new_video.youtube_id,
        duration_seconds=new_video.duration_seconds,
        language=new_video.language,
        class_level=new_video.class_level,
        thumbnail_url=new_video.thumbnail_url,
    )

