from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from backend.models.user import UserRole
import uuid

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str
    full_name: Optional[str] = None
    role: UserRole = UserRole.STUDENT
    board: Optional[str] = None
    student_class: Optional[int] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserLoginIdentifier(BaseModel):
    identifier: str  # Can be username or email
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class OnboardingRequest(BaseModel):
    full_name: str
    role: UserRole
    student_class: Optional[int] = None

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    username: str
    full_name: Optional[str] = None
    role: UserRole
    board: Optional[str] = None
    student_class: Optional[int] = None
    is_onboarded: bool = False
