from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.tracking import QuizAttempt
from backend.models.study_planner import StudyPlan, StudyPlanTask
from backend.models.notifications import Notification
from backend.models.leaderboard import PlayerRating

router = APIRouter(prefix="/dashboard-summary", tags=["Dashboard Summary"])


@router.get("")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_quizzes = db.query(QuizAttempt).filter(QuizAttempt.user_id == current_user.id).count()
    unread_notifs = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).count()

    rating = db.query(PlayerRating).filter(PlayerRating.user_id == current_user.id).first()
    elo = rating.elo if rating else 1200
    rank_tier = rating.rank_tier if rating else "Bronze"

    active_plan = db.query(StudyPlan).filter(
        StudyPlan.user_id == current_user.id,
        StudyPlan.is_active == True
    ).first()

    pending_tasks = 0
    if active_plan:
        pending_tasks = db.query(StudyPlanTask).filter(
            StudyPlanTask.plan_id == active_plan.id,
            StudyPlanTask.is_completed == False
        ).count()

    return {
        "streak_days": current_user.streak,
        "xp": current_user.xp,
        "level": current_user.level,
        "elo": elo,
        "rank_tier": rank_tier,
        "total_quizzes_taken": total_quizzes,
        "unread_notifications": unread_notifs,
        "pending_study_tasks": pending_tasks,
        "target_exam": current_user.board or "TN Board Class 12"
    }
