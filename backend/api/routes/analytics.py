from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.user import User
from backend.api.deps import get_current_user
from backend.services.analytics_service import AnalyticsService
from pydantic import BaseModel
from typing import List

router = APIRouter()

class AnalyticsResponse(BaseModel):
    focus_score: int
    predicted_score: int
    weak_topics: List[str]
    total_study_minutes: int

@router.get("/", response_model=AnalyticsResponse)
async def get_analytics(
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    try:
        analytics_data = AnalyticsService.get_user_analytics(db, user.id)
        return AnalyticsResponse(**analytics_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
