"""
Physics Sandbox Circuit & Apparatus Community Storage
======================================================
Allows students to build, test, and share custom physics circuits and challenge puzzles.
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import uuid
import datetime
from backend.api.deps import get_current_user
from backend.database import get_db
from backend.models.user import User
from backend.models.persistence import SandboxPuzzle
from sqlalchemy.orm import Session

sandbox_router = APIRouter(prefix="/sandbox", tags=["Physics Sandbox Studio"])

# In-memory store with persistent structure (ready for DB migration)
SAVED_SANDBOX_PUZZLES: Dict[str, Dict[str, Any]] = {
    "tn-circuit-bridge": {
        "id": "tn-circuit-bridge",
        "title": "Unbalanced Wheatstone Bridge Challenge",
        "author": "Prof. Ramanathan",
        "apparatus": "circuit",
        "components": [
            {"id": "r1", "type": "resistor", "value": 10, "x": 100, "y": 80},
            {"id": "r2", "type": "resistor", "value": 20, "x": 240, "y": 80},
            {"id": "r3", "type": "resistor", "value": 15, "x": 100, "y": 200},
            {"id": "r4", "type": "resistor", "value": 30, "x": 240, "y": 200},
            {"id": "galvo", "type": "galvanometer", "value": 0, "x": 170, "y": 140},
            {"id": "bat1", "type": "battery", "value": 12, "x": 170, "y": 280}
        ],
        "target_condition": "Adjust R4 so galvanometer deflection reaches exactly zero (null balance).",
        "created_at": "2026-11-09T10:00:00"
    }
}

class SandboxSaveRequest(BaseModel):
    title: str
    author: Optional[str] = "Student Scholar"
    apparatus: str = "circuit"
    components: List[Dict[str, Any]]
    target_condition: Optional[str] = "Find the balance condition."

@sandbox_router.get("/puzzles")
def list_community_puzzles(db: Session = Depends(get_db)):
    db_puzzles = db.query(SandboxPuzzle).order_by(SandboxPuzzle.created_at.desc()).all()
    if db_puzzles:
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
    return list(SAVED_SANDBOX_PUZZLES.values())

@sandbox_router.get("/puzzles/{puzzle_id}")
def get_puzzle(puzzle_id: str, db: Session = Depends(get_db)):
    p = db.query(SandboxPuzzle).filter(SandboxPuzzle.id == puzzle_id).first()
    if p:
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
    if puzzle_id not in SAVED_SANDBOX_PUZZLES:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    return SAVED_SANDBOX_PUZZLES[puzzle_id]

@sandbox_router.post("/puzzles/save")
def save_puzzle(req: SandboxSaveRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    puzzle_id = f"puzzle-{uuid.uuid4().hex[:8]}"
    row = SandboxPuzzle(
        id=puzzle_id,
        title=req.title,
        author=req.author,
        author_id=current_user.id,
        apparatus=req.apparatus,
        components=req.components,
        target_condition=req.target_condition or "Find the balance condition.",
    )
    db.add(row)
    db.commit()
    return {"status": "success", "puzzle_id": puzzle_id, "share_url": f"/sandbox?id={puzzle_id}"}
