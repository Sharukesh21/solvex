from fastapi import APIRouter
from backend.api.routes import auth, study, analytics, ai_mentor, chat, labs, physics, exams, teacher
from backend.api.routes.oauth import router as oauth_router
from backend.api.routes.admin import admin_router
from backend.websocket import voice_stream
from backend.websocket.battle_engine import battle_router
from backend.websocket.classroom_poll import classroom_router
from backend.ai.socratic_debate import debate_router
from backend.api.routes.sandbox import sandbox_router
from backend.api.routes.bilingual import bilingual_router
from backend.ai.exam_predictor import ExamPredictionEngine

from backend.api.routes.chat_history import router as chat_history_router
from backend.api.routes.notifications import router as notifications_router
from backend.api.routes.profile import router as profile_router
from backend.api.routes.notes_api import router as notes_router
from backend.api.routes.leaderboard import router as leaderboard_router
from backend.api.routes.study_planner import router as study_planner_router
from backend.api.routes.school_admin import router as school_admin_router
from backend.api.routes.payments import router as payments_router
from backend.api.routes.videos import router as videos_router
from backend.api.routes.study_groups import router as study_groups_router
from backend.api.routes.dashboard_summary import router as dashboard_summary_router

from pydantic import BaseModel
from typing import Dict, Any

class PredictorRequest(BaseModel):
    target_exam: str = "NEET"
    chapter_mastery: Dict[str, float] = {}
    chapter_retention: Dict[str, float] = {}

router = APIRouter()

router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
router.include_router(oauth_router, prefix="/auth", tags=["OAuth"])
router.include_router(chat.router, prefix="/chat", tags=["Chat & AI"])
router.include_router(labs.router, prefix="/labs", tags=["Virtual Labs"])
router.include_router(physics.router, prefix="/physics", tags=["Physics Content"])
router.include_router(study.router, prefix="/study", tags=["Study Tracking"])
router.include_router(analytics.router, prefix="/analytics", tags=["Analytics Engine"])
router.include_router(ai_mentor.router, prefix="/mentor", tags=["AI Mentor"])
router.include_router(exams.router, tags=["Examination Simulator"])
router.include_router(teacher.router, tags=["Teacher & Institution Ecosystem"])
router.include_router(admin_router, tags=["Admin & System Console"])
router.include_router(voice_stream.router, tags=["Voice Streaming"])
router.include_router(battle_router, tags=["1v1 Live Quiz Battle"])
router.include_router(classroom_router, tags=["Classroom Clicker Polls"])
router.include_router(debate_router, tags=["Socratic Debate"])
router.include_router(sandbox_router, tags=["Physics Sandbox"])
router.include_router(bilingual_router, tags=["Bilingual Tamil + English"])

# 🚀 Production Features Registered
router.include_router(chat_history_router)
router.include_router(notifications_router)
router.include_router(profile_router)
router.include_router(notes_router)
router.include_router(leaderboard_router)
router.include_router(study_planner_router)
router.include_router(school_admin_router)
router.include_router(payments_router)
router.include_router(videos_router)
router.include_router(study_groups_router)
router.include_router(dashboard_summary_router)

@router.post("/predictor/calculate", tags=["Exam Readiness Forecaster"])
def predict_score(req: PredictorRequest):
    return ExamPredictionEngine.calculate_exam_readiness(
        target_exam=req.target_exam,
        chapter_mastery=req.chapter_mastery,
        chapter_retention=req.chapter_retention
    )
