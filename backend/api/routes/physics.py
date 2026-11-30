"""
TN Physics API Routes
======================
Endpoints for browsing TN Physics content: chapters, topics, formulas, numericals, quiz.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Any
from pydantic import BaseModel, ConfigDict

from backend.database import get_db
from backend.models.content import TNChapter, TNTopic, TNSubtopic, TNFormula, TNNumerical, TNQuestion

router = APIRouter()


# ──────────────────────────────────────────────
# Response Schemas
# ──────────────────────────────────────────────

class ChapterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    student_class: int
    chapter_number: int
    chapter_name: str
    learning_objectives: Optional[list] = None

    def __init__(self, **data):
        data["id"] = str(data["id"])
        super().__init__(**data)


class FormulaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    formula_name: str
    formula: str
    variables: Optional[Any] = None
    units: Optional[Any] = None
    usage: Optional[str] = None
    chapter_name: str
    student_class: int


class NumericalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    question: str
    difficulty: Optional[str] = None
    given: Optional[list] = None
    formula: Optional[str] = None
    solution: Optional[str] = None
    answer: Optional[str] = None
    chapter_name: str
    student_class: int


class QuizQuestion(BaseModel):
    question: str
    question_type: Optional[str] = None
    options: Optional[list] = None
    answer: Optional[str] = None
    marks: Optional[int] = None


# ──────────────────────────────────────────────
# Chapters
# ──────────────────────────────────────────────

@router.get("/chapters", response_model=List[ChapterOut])
def list_chapters(
    student_class: Optional[int] = Query(None, alias="class"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=200, description="Max records to return"),
    db: Session = Depends(get_db)
):
    """List all chapters, optionally filtered by class (9, 10, 11, 12)."""
    from backend.services.physics_service import PhysicsService
    return PhysicsService.list_chapters(db, student_class, skip=skip, limit=limit)


@router.get("/chapters/{chapter_id}/topics")
def list_topics(chapter_id: str, db: Session = Depends(get_db)):
    """List all topics for a chapter."""
    from backend.services.physics_service import PhysicsService
    topics = PhysicsService.list_topics(db, chapter_id)
    if topics is None:
        raise HTTPException(status_code=404, detail="Chapter not found")
    return topics


# ──────────────────────────────────────────────
# Formulas
# ──────────────────────────────────────────────

@router.get("/formulas", response_model=List[FormulaOut])
def list_formulas(
    student_class: Optional[int] = Query(None, alias="class"),
    chapter_number: Optional[int] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=200, description="Max records to return"),
    db: Session = Depends(get_db)
):
    """List formulas. Filter by class, chapter, or keyword search."""
    from backend.services.physics_service import PhysicsService
    return PhysicsService.list_formulas(db, student_class, chapter_number, keyword, skip=skip, limit=limit)


# ──────────────────────────────────────────────
# Numericals
# ──────────────────────────────────────────────

@router.get("/numericals", response_model=List[NumericalOut])
def list_numericals(
    student_class: Optional[int] = Query(None, alias="class"),
    chapter_number: Optional[int] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=200, description="Max records to return"),
    db: Session = Depends(get_db)
):
    """List numerical problems."""
    from backend.services.physics_service import PhysicsService
    return PhysicsService.list_numericals(db, student_class, chapter_number, keyword, skip=skip, limit=limit)


# ──────────────────────────────────────────────
# Quiz
# ──────────────────────────────────────────────

@router.get("/quiz", response_model=List[QuizQuestion])
def get_quiz(
    student_class: int = Query(..., alias="class"),
    chapter_number: int = Query(...),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(10, ge=1, le=200, description="Max questions to return"),
    db: Session = Depends(get_db)
):
    """Get a random set of quiz questions for a specific chapter."""
    from backend.services.physics_service import PhysicsService
    quiz = PhysicsService.get_quiz(db, student_class, chapter_number, limit)
    if quiz is None:
        raise HTTPException(status_code=404, detail="Chapter not found")
    return quiz


# ──────────────────────────────────────────────
# Revision PDF Generator
# ──────────────────────────────────────────────

@router.get("/revision-pdf/{student_class}")
def download_revision_pdf(student_class: int):
    """Download a high-yield PDF revision booklet and formula sheet for the specified class."""
    from fastapi.responses import Response
    from backend.services.pdf_service import generate_revision_pdf
    if student_class < 6 or student_class > 12:
        raise HTTPException(status_code=400, detail="Only classes 6 to 12 are supported.")

    pdf_bytes = generate_revision_pdf(student_class)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=PhysicsAI_Class_{student_class}_Revision.pdf"
        }
    )

