"""
ai_mentor.py — TN Physics AI Mentor route.
Delegates to the main chat endpoint with learn mode.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from backend.database import get_db
from backend.ai.rag_pipeline import generate_answer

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
async def chat_with_mentor(
    req: MentorRequest,
    db: Session = Depends(get_db),
):
    """AI Mentor chat endpoint — powered by TN Physics RAG pipeline."""
    try:
        result = await generate_answer(
            query=req.message,
            mode=req.mode or "learn",
            student_class=req.student_class,
            language=req.language or "english",
            db=db,
        )
        return MentorResponse(
            reply=result["answer"],
            mode=result["mode"],
            sources=result["sources"],
        )
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Mentor error: {str(e)}")
