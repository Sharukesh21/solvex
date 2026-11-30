"""
Analytics & Student Intelligence API Routes — SOLVEX
=====================================================
Provides:
  - Overall student study analytics (focus score, predicted exam score, study minutes)
  - Knowledge graph queries (concepts, prerequisites, misconceptions)
  - Learning DNA analysis & adaptive mastery evaluation
"""

import logging
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.models.user import User
from backend.api.deps import get_current_user
from backend.services.analytics_service import AnalyticsService
from backend.ai.knowledge_graph import physics_knowledge_graph
from backend.ai.student_intelligence import student_intelligence

logger = logging.getLogger(__name__)
router = APIRouter()


class AnalyticsResponse(BaseModel):
    focus_score: int
    predicted_score: int
    weak_topics: List[str]
    total_study_minutes: int


class LearningStepRequest(BaseModel):
    chapter_name: str
    is_correct: bool
    seconds_taken: float = 30.0
    confidence: float = 70.0
    student_text: Optional[str] = None


class PrerequisiteResponse(BaseModel):
    concept: str
    prerequisites: List[str]


@router.get("", response_model=AnalyticsResponse)
@router.get("/", response_model=AnalyticsResponse)
async def get_analytics(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Retrieve personalized student intelligence analytics."""
    try:
        analytics_data = AnalyticsService.get_user_analytics(db, user.id)
        return AnalyticsResponse(**analytics_data)
    except Exception as e:
        logger.error(f"Failed to fetch analytics for user {user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Student analytics temporarily unavailable."
        )


@router.get("/knowledge-graph/prerequisites/{concept_key}", response_model=PrerequisiteResponse)
async def get_prerequisites(
    concept_key: str,
    user: User = Depends(get_current_user),
):
    """Return backward prerequisite dependencies for a physics concept."""
    prereqs = physics_knowledge_graph.get_prerequisite_chain(concept_key)
    return PrerequisiteResponse(concept=concept_key, prerequisites=prereqs)


@router.get("/knowledge-graph/concepts")
async def get_concepts_map(
    student_class: Optional[int] = None,
    keyword: Optional[str] = None,
    user: User = Depends(get_current_user),
):
    """Query physics curriculum concept nodes from the knowledge graph."""
    target_class = student_class or user.student_class
    nodes = physics_knowledge_graph.query_concept_map(student_class=target_class, keyword=keyword)
    return {"count": len(nodes), "concepts": nodes}


from backend.database import get_db
from backend.models.ecosystem import StudentDigitalTwin

@router.post("/student-intelligence/step")
async def process_learning_step(
    payload: LearningStepRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Evaluates student interaction, diagnoses misconceptions via the knowledge graph,
    and updates adaptive difficulty and retention decay curve using the real digital twin.
    """
    twin = db.query(StudentDigitalTwin).filter(StudentDigitalTwin.user_id == user.id).first()
    
    current_difficulty = twin.performance_band if (twin and twin.performance_band) else "Medium"
    concept_mastery = twin.mastery_map if (twin and twin.mastery_map) else {payload.chapter_name: 65.0}

    profile_snapshot = {
        "current_difficulty": current_difficulty,
        "consecutive_correct": 0,
        "consecutive_wrong": 0,
        "concept_mastery": concept_mastery,
    }

    result = student_intelligence.analyze_learning_step(
        user_profile=profile_snapshot,
        chapter_name=payload.chapter_name,
        is_correct=payload.is_correct,
        seconds_taken=payload.seconds_taken,
        confidence=payload.confidence,
        student_text=payload.student_text,
    )
    return result
