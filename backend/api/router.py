from fastapi import APIRouter
from backend.api.routes import auth, study, analytics, ai_mentor, chat, labs, physics

router = APIRouter()

router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
router.include_router(chat.router, prefix="/chat", tags=["Chat & AI"])
router.include_router(labs.router, prefix="/labs", tags=["Virtual Labs"])
router.include_router(physics.router, prefix="/physics", tags=["Physics Content"])
router.include_router(study.router, prefix="/study", tags=["Study Tracking"])
router.include_router(analytics.router, prefix="/analytics", tags=["Analytics Engine"])
router.include_router(ai_mentor.router, prefix="/mentor", tags=["AI Mentor"])
