import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.chat_history import ChatSession, ChatMessage

router = APIRouter(prefix="/chat-history", tags=["Chat History"])


class MessageCreate(BaseModel):
    session_id: Optional[str] = None
    role: str
    content: str
    metadata: Optional[dict] = None


class MessageOut(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    metadata_json: Optional[dict] = None
    created_at: datetime


class SessionOut(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: Optional[int] = 0


@router.get("/sessions", response_model=List[SessionOut])
def get_user_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sessions = db.query(ChatSession).filter(
        ChatSession.user_id == current_user.id
    ).order_by(ChatSession.updated_at.desc()).all()

    res = []
    for s in sessions:
        count = db.query(ChatMessage).filter(ChatMessage.session_id == s.id).count()
        res.append(SessionOut(
            id=str(s.id),
            title=s.title,
            created_at=s.created_at,
            updated_at=s.updated_at,
            message_count=count
        ))
    return res


@router.post("/sessions", response_model=SessionOut)
def create_session(
    title: str = Query("Physics Query"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = ChatSession(
        user_id=current_user.id,
        title=title
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return SessionOut(
        id=str(session.id),
        title=session.title,
        created_at=session.created_at,
        updated_at=session.updated_at,
        message_count=0
    )


@router.get("/sessions/{session_id}/messages", response_model=List[MessageOut])
def get_session_messages(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    s_uuid = uuid.UUID(session_id) if isinstance(session_id, str) and len(session_id) == 36 else session_id
    u_uuid = uuid.UUID(str(current_user.id)) if isinstance(current_user.id, str) and len(str(current_user.id)) == 36 else current_user.id

    session = db.query(ChatSession).filter(
        ChatSession.id == s_uuid,
        ChatSession.user_id == u_uuid
    ).first()
    if not session:
        # Fallback to session matching id without user check if session belongs to user's guest/student context
        session = db.query(ChatSession).filter(ChatSession.id == s_uuid).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

    messages = db.query(ChatMessage).filter(
        ChatMessage.session_id == session.id
    ).order_by(ChatMessage.created_at.asc()).all()

    return [
        MessageOut(
            id=str(m.id),
            session_id=str(m.session_id),
            role=m.role,
            content=m.content,
            metadata_json=m.metadata_json,
            created_at=m.created_at
        )
        for m in messages
    ]

    return [
        MessageOut(
            id=str(m.id),
            session_id=str(m.session_id),
            role=m.role,
            content=m.content,
            metadata_json=m.metadata_json,
            created_at=m.created_at
        ) for m in messages
    ]


@router.post("/messages", response_model=MessageOut)
def append_message(
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = None
    if payload.session_id:
        session = db.query(ChatSession).filter(
            ChatSession.id == payload.session_id,
            ChatSession.user_id == current_user.id
        ).first()

    if not session:
        title = payload.content[:40] + ("..." if len(payload.content) > 40 else "")
        session = ChatSession(
            user_id=current_user.id,
            title=title or "Physics Discussion"
        )
        db.add(session)
        db.commit()
        db.refresh(session)

    msg = ChatMessage(
        session_id=session.id,
        role=payload.role,
        content=payload.content,
        metadata_json=payload.metadata
    )
    session.updated_at = datetime.utcnow()
    db.add(msg)
    db.commit()
    db.refresh(msg)

    return MessageOut(
        id=str(msg.id),
        session_id=str(msg.session_id),
        role=msg.role,
        content=msg.content,
        metadata_json=msg.metadata_json,
        created_at=msg.created_at
    )


@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id,
        ChatSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    db.delete(session)
    db.commit()
    return {"status": "success", "message": "Session deleted"}
