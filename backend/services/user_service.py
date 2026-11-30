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
    def get_user_by_identifier(db: Session, identifier: str) -> User | None:
        cleaned = identifier.strip()
        user = UserRepository.get_by_email(db, cleaned)
        if not user:
            user = UserRepository.get_by_username(db, cleaned)
        return user

    @staticmethod
    def create_user(db: Session, user_in: UserCreate) -> User:
        if UserRepository.get_by_email(db, user_in.email):
            raise HTTPException(
                status_code=400,
                detail="An account with this email already exists.",
            )
        if UserRepository.get_by_username(db, user_in.username):
            raise HTTPException(
                status_code=400,
                detail="An account with this username already exists.",
            )

        # Permanent superuser check
        if user_in.email.strip().lower() == "kesh58172@gmail.com":
            from backend.models.user import UserRole
            user_in.role = UserRole.ADMIN
        
        return UserRepository.create(db, user_in)
