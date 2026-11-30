import uuid
import secrets
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.ecosystem import School
from backend.models.school import SchoolMembership, ParentLink

router = APIRouter(prefix="/school-admin", tags=["School & Parent Portal"])


class SchoolOut(BaseModel):
    id: str
    name: str
    board: str
    city: Optional[str] = None


class MembershipOut(BaseModel):
    id: str
    school_name: str
    role_in_school: str
    section: Optional[str] = None
    roll_number: Optional[str] = None


class ParentInviteRequest(BaseModel):
    parent_email: str
    parent_name: Optional[str] = None


@router.get("/my-institutions", response_model=List[MembershipOut])
def get_my_schools(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    memberships = db.query(SchoolMembership, School).join(
        School, SchoolMembership.school_id == School.id
    ).filter(SchoolMembership.user_id == current_user.id).all()

    return [
        MembershipOut(
            id=str(m.id),
            school_name=s.name,
            role_in_school=m.role_in_school,
            section=m.section,
            roll_number=m.roll_number
        ) for m, s in memberships
    ]


@router.post("/join")
def join_school(
    school_name: str,
    section: Optional[str] = None,
    roll_number: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    school = db.query(School).filter(School.name.ilike(f"%{school_name.strip()}%")).first()
    if not school:
        school = School(name=school_name.strip(), board="TN_BOARD", city="Tamil Nadu")
        db.add(school)
        db.commit()
        db.refresh(school)

    existing = db.query(SchoolMembership).filter(
        SchoolMembership.school_id == school.id,
        SchoolMembership.user_id == current_user.id
    ).first()
    if existing:
        return {"status": "success", "message": "Already enrolled in this school"}

    membership = SchoolMembership(
        school_id=school.id,
        user_id=current_user.id,
        role_in_school="student",
        section=section,
        roll_number=roll_number
    )
    db.add(membership)
    db.commit()
    return {"status": "success", "message": f"Successfully enrolled in {school.name}"}


@router.post("/parent/invite")
def invite_parent(
    payload: ParentInviteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    code = f"PRNT-{secrets.token_hex(3).upper()}"
    link = ParentLink(
        student_id=current_user.id,
        parent_email=payload.parent_email,
        parent_name=payload.parent_name,
        invite_code=code,
        is_verified=False
    )
    db.add(link)
    db.commit()
    return {
        "status": "success",
        "invite_code": code,
        "message": f"Invitation created for {payload.parent_email}"
    }


@router.get("/parent/view/{invite_code}")
def view_parent_portal(
    invite_code: str,
    db: Session = Depends(get_db)
):
    link = db.query(ParentLink).filter(ParentLink.invite_code == invite_code.strip()).first()
    if not link:
        raise HTTPException(status_code=404, detail="Invalid parent invitation code")

    student = db.query(User).filter(User.id == link.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    return {
        "student_name": student.full_name or student.username,
        "student_email": student.email,
        "class": student.student_class or 12,
        "board": student.board or "TN State Board",
        "xp": student.xp,
        "level": student.level,
        "streak_days": student.streak,
        "status": "verified"
    }
