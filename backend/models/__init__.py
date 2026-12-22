from backend.database import Base
from backend.models.user import User, UserRole
from backend.models.content import (
    TNChapter, TNTopic, TNSubtopic, TNFormula, TNNumerical,
    TNQuestion, TNLabExperiment, TNTamilGlossary, ContentEmbedding
)
from backend.models.study import StudySession
from backend.models.tracking import LabSession, QuizAttempt
from backend.models.ecosystem import (
    School, SchoolClass, ExamPaper, ExamSubmission, Assignment, StudentDigitalTwin
)
from backend.models.chat_history import ChatSession, ChatMessage
from backend.models.notifications import Notification
from backend.models.user_profile import UserProfile, PasswordResetToken
from backend.models.notes import Note, QuestionBookmark
from backend.models.leaderboard import PlayerRating, Badge
from backend.models.study_planner import StudyPlan, StudyPlanTask
from backend.models.school import SchoolMembership, ParentLink
from backend.models.payments import Subscription, PaymentOrder
from backend.models.video_library import ChapterVideo
from backend.models.study_groups import StudyGroup, StudyGroupMember, StudyGroupMessage
from backend.models.persistence import StudentMemory, ChatFeedback, SandboxPuzzle

__all__ = [
    "Base",
    "User",
    "UserRole",
    "TNChapter",
    "TNTopic",
    "TNSubtopic",
    "TNFormula",
    "TNNumerical",
    "TNQuestion",
    "TNLabExperiment",
    "TNTamilGlossary",
    "ContentEmbedding",
    "StudySession",
    "LabSession",
    "QuizAttempt",
    "School",
    "SchoolClass",
    "ExamPaper",
    "ExamSubmission",
    "Assignment",
    "StudentDigitalTwin",
    "ChatSession",
    "ChatMessage",
    "Notification",
    "UserProfile",
    "PasswordResetToken",
    "Note",
    "QuestionBookmark",
    "PlayerRating",
    "Badge",
    "StudyPlan",
    "StudyPlanTask",
    "SchoolMembership",
    "ParentLink",
    "Subscription",
    "PaymentOrder",
    "ChapterVideo",
    "StudyGroup",
    "StudyGroupMember",
    "StudyGroupMessage",
]
