import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.notes import Note, QuestionBookmark

router = APIRouter(prefix="/notes", tags=["Notes & Bookmarks"])


class NoteCreate(BaseModel):
    title: str
    content: str
    chapter_id: Optional[str] = None
    tags: Optional[List[str]] = None


class NoteOut(BaseModel):
    id: str
    title: str
    content: str
    chapter_id: Optional[str] = None
    tags: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class BookmarkCreate(BaseModel):
    question_id: Optional[str] = None   # auto-generated if not supplied (manual MCQ)
    question_text: str
    explanation: Optional[str] = None
    chapter: Optional[str] = None
    difficulty: Optional[str] = "medium"
    source: Optional[str] = "manual"    # "manual" | "quiz" | "exam"
    options: Optional[dict] = None      # {"A":"..","B":"..","C":"..","D":".."} for display
    correct_answer: Optional[str] = None


class BookmarkOut(BaseModel):
    id: str
    question_id: str
    question_text: str
    explanation: Optional[str] = None
    chapter: Optional[str] = None
    difficulty: Optional[str] = "medium"
    created_at: datetime


@router.get("", response_model=List[NoteOut])
def get_user_notes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notes = db.query(Note).filter(Note.user_id == current_user.id).order_by(Note.updated_at.desc()).all()
    return [
        NoteOut(
            id=str(n.id),
            title=n.title,
            content=n.content,
            chapter_id=n.chapter_id,
            tags=n.tags,
            created_at=n.created_at,
            updated_at=n.updated_at
        ) for n in notes
    ]


@router.post("", response_model=NoteOut)
def create_note(
    payload: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = Note(
        user_id=current_user.id,
        title=payload.title,
        content=payload.content,
        chapter_id=payload.chapter_id,
        tags=payload.tags
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return NoteOut(
        id=str(note.id),
        title=note.title,
        content=note.content,
        chapter_id=note.chapter_id,
        tags=note.tags,
        created_at=note.created_at,
        updated_at=note.updated_at
    )


@router.delete("/{note_id}")
def delete_note(
    note_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(Note.id == note_id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(note)
    db.commit()
    return {"status": "success", "message": "Note deleted"}


@router.get("/bookmarks", response_model=List[BookmarkOut])
def get_bookmarks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bookmarks = db.query(QuestionBookmark).filter(
        QuestionBookmark.user_id == current_user.id
    ).order_by(QuestionBookmark.created_at.desc()).all()

    return [
        BookmarkOut(
            id=str(b.id),
            question_id=b.question_id,
            question_text=b.question_text,
            explanation=b.explanation,
            chapter=b.chapter,
            difficulty=b.difficulty,
            created_at=b.created_at
        ) for b in bookmarks
    ]


@router.post("/bookmarks", response_model=BookmarkOut)
def create_bookmark(
    payload: BookmarkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(QuestionBookmark).filter(
        QuestionBookmark.user_id == current_user.id,
        QuestionBookmark.question_id == payload.question_id
    ).first()
    if existing and payload.question_id:
        return BookmarkOut(
            id=str(existing.id),
            question_id=existing.question_id,
            question_text=existing.question_text,
            explanation=existing.explanation,
            chapter=existing.chapter,
            difficulty=existing.difficulty,
            created_at=existing.created_at
        )

    # Auto-generate a question_id for manually entered MCQs
    q_id = payload.question_id or f"manual_{uuid.uuid4().hex[:12]}"

    bm = QuestionBookmark(
        user_id=current_user.id,
        question_id=q_id,
        question_text=payload.question_text,
        explanation=payload.explanation,
        chapter=payload.chapter,
        difficulty=payload.difficulty
    )
    db.add(bm)
    db.commit()
    db.refresh(bm)
    return BookmarkOut(
        id=str(bm.id),
        question_id=bm.question_id,
        question_text=bm.question_text,
        explanation=bm.explanation,
        chapter=bm.chapter,
        difficulty=bm.difficulty,
        created_at=bm.created_at
    )


@router.delete("/bookmarks/{bookmark_id}")
def delete_bookmark(
    bookmark_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bm = db.query(QuestionBookmark).filter(
        QuestionBookmark.id == bookmark_id,
        QuestionBookmark.user_id == current_user.id
    ).first()
    if not bm:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    db.delete(bm)
    db.commit()
    return {"status": "success", "message": "Bookmark removed"}
