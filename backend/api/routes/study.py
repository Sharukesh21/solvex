from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from backend.database import get_db
from backend.models.study import StudySession
from backend.middleware.auth import get_current_user
from pydantic import BaseModel, UUID4

router = APIRouter()

class StartSessionRequest(BaseModel):
    subject: str

class StartSessionResponse(BaseModel):
    session_id: UUID4

class EndSessionResponse(BaseModel):
    duration_minutes: int

@router.post("/start", response_model=StartSessionResponse)
async def start_session(
    request: StartSessionRequest, 
    db: Session = Depends(get_db), 
    user=Depends(get_current_user)
):
    try:
        user_id = user.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="User ID not found in token")
            
        new_session = StudySession(
            user_id=user_id,
            subject=request.subject,
            start_time=datetime.utcnow()
        )
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        
        return {"session_id": new_session.id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/end/{session_id}", response_model=EndSessionResponse)
async def end_session(
    session_id: UUID4, 
    db: Session = Depends(get_db), 
    user=Depends(get_current_user)
):
    try:
        user_id = user.get("sub")
        study_session = db.query(StudySession).filter(
            StudySession.id == session_id, 
            StudySession.user_id == user_id
        ).first()
        
        if not study_session:
            raise HTTPException(status_code=404, detail="Session not found")
            
        if study_session.end_time:
            raise HTTPException(status_code=400, detail="Session already ended")
            
        end_time = datetime.utcnow()
        duration = int((end_time - study_session.start_time).total_seconds() / 60)
        
        study_session.end_time = end_time
        study_session.duration_minutes = duration
        
        db.commit()
        db.refresh(study_session)
        
        return {"duration_minutes": duration}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
