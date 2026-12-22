"""
Physics Sandbox Circuit & Apparatus Community Storage
======================================================
Allows students to build, test, and share custom physics circuits and challenge puzzles.
"""

import json
import math
import uuid
from fastapi import APIRouter, HTTPException, Depends, Query, Request
from pydantic import BaseModel, Field, field_validator
from typing import Dict, Any, List, Optional
from backend.api.deps import get_current_user
from backend.database import get_db
from backend.models.user import User
from backend.models.persistence import SandboxPuzzle
from backend.core.limiter import limiter
from sqlalchemy.orm import Session

sandbox_router = APIRouter(prefix="/sandbox", tags=["Physics Sandbox Studio"])

ALLOWED_APPARATUS = {"circuit", "pendulum", "optics", "mechanics"}
ALLOWED_COMPONENT_TYPES = {
    "resistor", "battery", "capacitor", "inductor", "switch",
    "galvanometer", "ammeter", "voltmeter", "bulb", "wire",
    "pendulum_bob", "lens", "mirror", "prism", "mass", "spring",
}


class SandboxComponent(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    type: str = Field(..., min_length=1, max_length=32)
    value: Optional[float] = Field(default=0.0, ge=-1e6, le=1e6)
    x: Optional[float] = Field(default=0.0, ge=-1e4, le=1e4)
    y: Optional[float] = Field(default=0.0, ge=-1e4, le=1e4)

    @field_validator("type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        if v.lower() not in ALLOWED_COMPONENT_TYPES:
            raise ValueError(f"Unsupported component type '{v}'.")
        return v.lower()

    @field_validator("value", "x", "y")
    @classmethod
    def validate_finite(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and not math.isfinite(v):
            raise ValueError("Component numeric values must be finite.")
        return v


class SandboxSaveRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    author: Optional[str] = Field(default="Student Scholar", max_length=80)
    apparatus: str = Field(default="circuit", max_length=32)
    components: List[SandboxComponent] = Field(..., min_length=1, max_length=100)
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
@limiter.limit("20/minute")
def save_puzzle(
    request: Request,
    req: SandboxSaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if req.apparatus not in ALLOWED_APPARATUS:
        raise HTTPException(status_code=400, detail=f"Unsupported apparatus. Allowed: {sorted(ALLOWED_APPARATUS)}")
    serialized_components = [c.model_dump() for c in req.components]
    if len(json.dumps(serialized_components).encode("utf-8")) > 32768:
        raise HTTPException(status_code=400, detail="Components payload exceeds 32 KB limit.")
    puzzle_id = f"puzzle-{uuid.uuid4().hex[:8]}"
    row = SandboxPuzzle(
        id=puzzle_id,
        title=req.title.strip(),
        author=(current_user.full_name or current_user.username or "Student Scholar")[:80],
        author_id=current_user.id,
        apparatus=req.apparatus,
        components=serialized_components,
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
