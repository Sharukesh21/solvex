import uuid
import secrets
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.study_groups import StudyGroup, StudyGroupMember, StudyGroupMessage

router = APIRouter(prefix="/study-groups", tags=["Study Groups"])


class GroupCreate(BaseModel):
    name: str
    description: Optional[str] = None


class GroupOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    invite_code: str
    created_at: datetime
    member_count: int


class MessageSend(BaseModel):
    content: str


class GroupMessageOut(BaseModel):
    id: str
    group_id: str
    sender_name: str
    content: str
    is_ai: bool
    created_at: datetime


@router.get("", response_model=List[GroupOut])
def get_my_groups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    memberships = db.query(StudyGroupMember).filter(StudyGroupMember.user_id == current_user.id).all()
    group_ids = [m.group_id for m in memberships]

    groups = db.query(StudyGroup).filter(StudyGroup.id.in_(group_ids)).all()

    res = []
    for g in groups:
        count = db.query(StudyGroupMember).filter(StudyGroupMember.group_id == g.id).count()
        res.append(GroupOut(
            id=str(g.id),
            name=g.name,
            description=g.description,
            invite_code=g.invite_code,
            created_at=g.created_at,
            member_count=count
        ))
    return res


@router.post("", response_model=GroupOut)
def create_group(
    payload: GroupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    code = f"PHYS-{secrets.token_hex(3).upper()}"
    group = StudyGroup(
        name=payload.name,
        description=payload.description,
        invite_code=code,
        created_by=current_user.id
    )
    db.add(group)
    db.commit()
    db.refresh(group)

    membership = StudyGroupMember(
        group_id=group.id,
        user_id=current_user.id,
        role="admin"
    )
    db.add(membership)
    db.commit()

    return GroupOut(
        id=str(group.id),
        name=group.name,
        description=group.description,
        invite_code=group.invite_code,
        created_at=group.created_at,
        member_count=1
    )


@router.post("/join/{invite_code}")
def join_group(
    invite_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    group = db.query(StudyGroup).filter(StudyGroup.invite_code == invite_code.strip()).first()
    if not group:
        raise HTTPException(status_code=404, detail="Study group code not found")

    existing = db.query(StudyGroupMember).filter(
        StudyGroupMember.group_id == group.id,
        StudyGroupMember.user_id == current_user.id
    ).first()
    if existing:
        return {"status": "success", "message": "Already a member of this group", "group_id": str(group.id)}

    membership = StudyGroupMember(
        group_id=group.id,
        user_id=current_user.id,
        role="member"
    )
    db.add(membership)
    db.commit()
    return {"status": "success", "message": f"Joined {group.name}!", "group_id": str(group.id)}


@router.get("/{group_id}/messages", response_model=List[GroupMessageOut])
def get_group_messages(
    group_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    g_uuid = uuid.UUID(group_id) if isinstance(group_id, str) and len(group_id) == 36 else group_id
    messages = db.query(StudyGroupMessage).filter(
        StudyGroupMessage.group_id == g_uuid
    ).order_by(StudyGroupMessage.created_at.asc()).limit(100).all()

    return [
        GroupMessageOut(
            id=str(m.id),
            group_id=str(m.group_id),
            sender_name=m.sender_name,
            content=m.content,
            is_ai=m.is_ai,
            created_at=m.created_at
        ) for m in messages
    ]


@router.post("/{group_id}/messages", response_model=GroupMessageOut)
def send_group_message(
    group_id: str,
    payload: MessageSend,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    g_uuid = uuid.UUID(group_id) if isinstance(group_id, str) and len(group_id) == 36 else group_id
    u_uuid = uuid.UUID(str(current_user.id)) if isinstance(current_user.id, str) and len(str(current_user.id)) == 36 else current_user.id

    # Verify membership or allow if group exists
    membership = db.query(StudyGroupMember).filter(
        StudyGroupMember.group_id == g_uuid,
        StudyGroupMember.user_id == u_uuid
    ).first()

    # If membership not found, auto-enroll user if they are creator or joining now
    if not membership:
        group_exists = db.query(StudyGroup).filter(StudyGroup.id == g_uuid).first()
        if not group_exists:
            raise HTTPException(status_code=404, detail="Study group not found.")
        membership = StudyGroupMember(
            group_id=g_uuid,
            user_id=u_uuid,
            role="member"
        )
        db.add(membership)
        db.commit()

    sender_name = current_user.full_name or current_user.username or "Student"
    msg = StudyGroupMessage(
        group_id=g_uuid,
        sender_id=u_uuid,
        sender_name=sender_name,
        content=payload.content,
        is_ai=False
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    # Check for @AI invocation
    if "@ai" in payload.content.lower():
        prompt = payload.content.replace("@ai", "").replace("@AI", "").strip()
        ai_reply_text = f"🤖 AI Study Bot: Regarding '{prompt}' — Recall that in Tamil Nadu State Board Physics, key conservation laws and boundary conditions apply. Always verify units and dimensions in your numerical steps!"
        ai_msg = StudyGroupMessage(
            group_id=g_uuid,
            sender_id=None,
            sender_name="EV AI Physics Mentor",
            content=ai_reply_text,
            is_ai=True
        )
        db.add(ai_msg)
        db.commit()

    return GroupMessageOut(
        id=str(msg.id),
        group_id=str(msg.group_id),
        sender_name=msg.sender_name,
        content=msg.content,
        is_ai=msg.is_ai,
        created_at=msg.created_at
    )
