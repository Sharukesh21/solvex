from sqlalchemy.orm import Session
from backend.models.user import User
from backend.schemas.user import UserCreate
from backend.repositories.user_repository import UserRepository
from fastapi import HTTPException

class UserService:
    @staticmethod
    def get_user_by_email(db: Session, email: str) -> User | None:
        return UserRepository.get_by_email(db, email)

    @staticmethod
    def get_user_by_username(db: Session, username: str) -> User | None:
        return UserRepository.get_by_username(db, username)

    @staticmethod
    def create_user(db: Session, user_in: UserCreate) -> User:
        if UserRepository.get_by_email(db, user_in.email):
            raise HTTPException(
                status_code=400,
                detail="The user with this email already exists in the system.",
            )
        if UserRepository.get_by_username(db, user_in.username):
            raise HTTPException(
                status_code=400,
                detail="The user with this username already exists in the system.",
            )
        
        return UserRepository.create(db, user_in)
