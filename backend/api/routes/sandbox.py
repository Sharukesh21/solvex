"""
Physics Sandbox Circuit & Apparatus Community Storage
======================================================
Allows students to build, test, and share custom physics circuits and challenge puzzles.
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
import uuid
from backend.api.deps import get_current_user
from backend.database import get_db
from backend.models.user import User
from backend.models.persistence import SandboxPuzzle
from sqlalchemy.orm import Session

sandbox_router = APIRouter(prefix="/sandbox", tags=["Physics Sandbox Studio"])

ALLOWED_APPARATUS = {"circuit", "pendulum", "optics", "mechanics"}


class SandboxSaveRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    author: Optional[str] = Field(default="Student Scholar", max_length=80)
    apparatus: str = Field(default="circuit", max_length=32)
    components: List[Dict[str, Any]] = Field(..., min_length=1, max_length=100)
    target_condition: Optional[str] = Field(default="Find the balance condition.", max_length=500)


@sandbox_router.get("/puzzles")
def list_community_puzzles(
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    db_puzzles = (
        db.query(SandboxPuzzle)
        .order_by(SandboxPuzzle.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": p.id,
            "title": p.title,
            "author": p.author,
            "author_id": str(p.author_id) if p.author_id else None,
            "apparatus": p.apparatus,
            "components": p.components,
            "target_condition": p.target_condition,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        }
        for p in db_puzzles
    ]


@sandbox_router.get("/puzzles/{puzzle_id}")
def get_puzzle(puzzle_id: str, db: Session = Depends(get_db)):
    p = db.query(SandboxPuzzle).filter(SandboxPuzzle.id == puzzle_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    return {
        "id": p.id,
        "title": p.title,
        "author": p.author,
        "author_id": str(p.author_id) if p.author_id else None,
        "apparatus": p.apparatus,
        "components": p.components,
        "target_condition": p.target_condition,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@sandbox_router.post("/puzzles/save")
def save_puzzle(
    req: SandboxSaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if req.apparatus not in ALLOWED_APPARATUS:
        raise HTTPException(status_code=400, detail=f"Unsupported apparatus. Allowed: {sorted(ALLOWED_APPARATUS)}")
    puzzle_id = f"puzzle-{uuid.uuid4().hex[:8]}"
    row = SandboxPuzzle(
        id=puzzle_id,
        title=req.title.strip(),
        author=(current_user.full_name or current_user.username or req.author or "Student Scholar")[:80],
        author_id=current_user.id,
        apparatus=req.apparatus,
        components=req.components,
        target_condition=(req.target_condition or "Find the balance condition.").strip(),
    )
    db.add(row)
    db.commit()
    return {"status": "success", "puzzle_id": puzzle_id, "share_url": f"/sandbox?id={puzzle_id}"}


@sandbox_router.delete("/puzzles/{puzzle_id}")
def delete_puzzle(
    puzzle_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.query(SandboxPuzzle).filter(SandboxPuzzle.id == puzzle_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    if p.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this puzzle")
    db.delete(p)
    db.commit()
    return {"status": "deleted", "puzzle_id": puzzle_id}
