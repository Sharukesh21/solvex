from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.models.study import StudySession
from backend.models.tracking import QuizAttempt
import uuid

class AnalyticsService:
    @staticmethod
    def get_user_analytics(db: Session, user_id: uuid.UUID) -> dict:
        # 1. Calculate Total Study Minutes
        total_minutes_result = db.query(func.sum(StudySession.duration_minutes)).filter(
            StudySession.user_id == user_id,
            StudySession.duration_minutes != None
        ).scalar()
        
        total_minutes = total_minutes_result if total_minutes_result else 0
        study_hours = total_minutes / 60.0

        # 2. Calculate Average Quiz Accuracy
        avg_accuracy_result = db.query(func.avg(QuizAttempt.accuracy)).filter(
            QuizAttempt.user_id == user_id
        ).scalar()
        
        avg_accuracy = avg_accuracy_result if avg_accuracy_result else 0.0

        # 3. Calculate Focus Score
        # E.g. normalized where 10 hours of study + 100% accuracy = 100 focus score
        focus_score = round(min(100, (study_hours * 4.0) + (avg_accuracy * 60.0)))

        # 4. Calculate Predicted Exam Score
        predicted_score = round(min(100, (focus_score * 0.5) + (avg_accuracy * 50.0)))

        # 5. Identify Weak Topics
        # Topics where average accuracy is less than 60%
        weak_topics_query = db.query(
            QuizAttempt.chapter, 
            func.avg(QuizAttempt.accuracy).label('avg_acc')
        ).filter(
            QuizAttempt.user_id == user_id
        ).group_by(QuizAttempt.chapter).having(
            func.avg(QuizAttempt.accuracy) < 0.6
        ).all()
        
        weak_topics = [topic.chapter for topic in weak_topics_query]

        return {
            "focus_score": focus_score,
            "predicted_score": predicted_score,
            "weak_topics": weak_topics,
            "total_study_minutes": total_minutes
        }
