"""Phase 2: Database Transaction, Rollback & Constraint Integrity Tests."""
import pytest
from sqlalchemy.exc import IntegrityError
from backend.models.user import User
from backend.auth.security import get_password_hash


def test_duplicate_email_raises_integrity_error_and_rolls_back(db_session):
    u1 = User(
        email="dup_test@example.com",
        username="dup_user_1",
        hashed_password=get_password_hash("Pass123!"),
        role="student",
        is_active=True,
    )
    db_session.add(u1)
    db_session.commit()

    u2 = User(
        email="dup_test@example.com",
        username="dup_user_2",
        hashed_password=get_password_hash("Pass123!"),
        role="student",
        is_active=True,
    )
    db_session.add(u2)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Session remains usable after rollback
    found = db_session.query(User).filter(User.email == "dup_test@example.com").first()
    assert found is not None
    assert found.username == "dup_user_1"
