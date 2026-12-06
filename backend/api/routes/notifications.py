import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.notifications import Notification

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationOut(BaseModel):
    id: str
    title: str
    message: str
    category: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime


class NotificationCreate(BaseModel):
    title: str
    message: str
    category: str = "system"
    link: Optional[str] = None


@router.get("", response_model=List[NotificationOut])
def get_user_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notifs = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(Notification.created_at.desc()).limit(50).all()

    return [
        NotificationOut(
            id=str(n.id),
            title=n.title,
            message=n.message,
            category=n.category,
            link=n.link,
            is_read=n.is_read,
            created_at=n.created_at
        ) for n in notifs
    ]


@router.post("", response_model=NotificationOut)
def create_notification(
    payload: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notif = Notification(
        user_id=current_user.id,
        title=payload.title,
        message=payload.message,
        category=payload.category,
        link=payload.link
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return NotificationOut(
        id=str(notif.id),
        title=notif.title,
        message=notif.message,
        category=notif.category,
        link=notif.link,
        is_read=notif.is_read,
        created_at=notif.created_at
    )


@router.patch("/{notif_id}/read")
def mark_read(
    notif_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notif = db.query(Notification).filter(
        Notification.id == notif_id,
        Notification.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"status": "success", "id": notif_id}


@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return unread notification count for live bell badge."""
    from backend.models.notification import Notification
    count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    return {"unread_count": count}


@router.post("/mark-all-read")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).update({Notification.is_read: True})
    db.commit()
    return {"status": "success", "message": "All notifications marked as read"}
