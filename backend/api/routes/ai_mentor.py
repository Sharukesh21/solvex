"""
ai_mentor.py — TN Physics AI Mentor route.
=========================================
FIX: Added authentication (`get_current_user`) to stop open token draining / abuse.
FIX: Added rate limiting per client to prevent spam.
FIX: Sanitized error responses instead of leaking internal exceptions.
"""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.ai.rag_pipeline import generate_answer
from backend.core.limiter import limiter
from backend.models.user import User
from backend.api.deps import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(tags=["AI Mentor"])


class MentorRequest(BaseModel):
    message: str
    mode: Optional[str] = "learn"
    student_class: Optional[int] = None
    language: Optional[str] = "english"


class MentorResponse(BaseModel):
    reply: str
    mode: str
    sources: list


@router.post("/chat", response_model=MentorResponse)
@limiter.limit("20/minute")
async def chat_with_mentor(
    request: Request,
    req: MentorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI Mentor chat endpoint — authenticated & rate-limited, powered by TN Physics RAG pipeline."""
    try:
        student_class = req.student_class or current_user.student_class
        result = await generate_answer(
            query=req.message,
            mode=req.mode or "learn",
            student_class=student_class,
            language=req.language or "english",
            db=db,
        )
        return MentorResponse(
            reply=result["answer"],
            mode=result["mode"],
            sources=result["sources"],
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    except Exception as e:
        logger.error(f"AI Mentor error for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI Mentor service temporarily unavailable. Please try again."
        )
