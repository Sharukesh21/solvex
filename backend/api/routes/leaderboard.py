import uuid
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.leaderboard import PlayerRating, Badge

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard & ELO"])


class LeaderboardEntry(BaseModel):
    user_id: str
    username: str
    full_name: str
    elo: int
    wins: int
    losses: int
    draws: int
    rank_tier: str
    rank_number: int


class BadgeOut(BaseModel):
    badge_key: str
    title: str
    description: str
    icon_name: str
    unlocked_at: datetime


@router.get("", response_model=List[LeaderboardEntry])
def get_global_leaderboard(
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    results = db.query(PlayerRating, User).join(
        User, PlayerRating.user_id == User.id
    ).order_by(desc(PlayerRating.elo)).limit(limit).all()

    leaderboard = []
    for rank, (rating, user) in enumerate(results, start=1):
        leaderboard.append(LeaderboardEntry(
            user_id=str(user.id),
            username=user.username or "Anonymous",
            full_name=user.full_name or "Physics Scholar",
            elo=rating.elo,
            wins=rating.wins,
            losses=rating.losses,
            draws=rating.draws,
            rank_tier=rating.rank_tier,
            rank_number=rank
        ))
    return leaderboard


@router.get("/me")
def get_my_rating(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rating = db.query(PlayerRating).filter(PlayerRating.user_id == current_user.id).first()
    if not rating:
        rating = PlayerRating(user_id=current_user.id, elo=1200, wins=0, losses=0, draws=0, rank_tier="Bronze")
        db.add(rating)
        db.commit()
        db.refresh(rating)

    higher_count = db.query(PlayerRating).filter(PlayerRating.elo > rating.elo).count()
    badges = db.query(Badge).filter(Badge.user_id == current_user.id).all()

    return {
        "user_id": str(current_user.id),
        "elo": rating.elo,
        "wins": rating.wins,
        "losses": rating.losses,
        "draws": rating.draws,
        "rank_tier": rating.rank_tier,
        "rank_number": higher_count + 1,
        "badges": [
            BadgeOut(
                badge_key=b.badge_key,
                title=b.title,
                description=b.description,
                icon_name=b.icon_name,
                unlocked_at=b.unlocked_at
            ) for b in badges
        ]
    }
