"""Automated tests for tests/load/seed_loadtest_users.py."""
import importlib.util
from pathlib import Path
from unittest.mock import MagicMock
import pytest
from sqlalchemy.exc import SQLAlchemyError

from backend.auth.security import get_password_hash, verify_password
from backend.models.user import User, UserRole

_SEED_PATH = Path(__file__).resolve().parents[2] / "tests" / "load" / "seed_loadtest_users.py"
_SPEC = importlib.util.spec_from_file_location("seed_loadtest_users", _SEED_PATH)
_MOD = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_MOD)

LOADTEST_EMAIL_DOMAIN = _MOD.LOADTEST_EMAIL_DOMAIN
LOADTEST_EMAIL_PREFIX = _MOD.LOADTEST_EMAIL_PREFIX
assert_non_production_environment = _MOD.assert_non_production_environment
cleanup_loadtest_users = _MOD.cleanup_loadtest_users
seed_loadtest_users = _MOD.seed_loadtest_users


def test_refuses_production_environment():
    with pytest.raises(RuntimeError, match="production"):
        assert_non_production_environment("production")
    with pytest.raises(RuntimeError, match="prod"):
        assert_non_production_environment("prod")
    # Staging and development are allowed
    assert_non_production_environment("staging")
    assert_non_production_environment("development")


def test_seed_is_idempotent_and_preserves_existing_users(db_session):
    # Pre-seed an existing user with a custom password and role
    existing_email = f"{LOADTEST_EMAIL_PREFIX}1@{LOADTEST_EMAIL_DOMAIN}"
    existing = User(
        email=existing_email,
        username="custom_existing_user",
        full_name="Existing User",
        hashed_password=get_password_hash("OriginalPassword123!"),
        role=UserRole.TEACHER,
        is_onboarded=True,
        is_active=True,
    )
    db_session.add(existing)
    db_session.commit()

    # First run: skips user 1, creates user 2
    res1 = seed_loadtest_users(db_session, count=2, password="NewLoadTestPassword123!", env="staging")
    assert res1 == {"created": 1, "skipped": 1}

    # Verify existing user's password and role were NOT overwritten
    refreshed = db_session.query(User).filter(User.email == existing_email).first()
    assert refreshed.role == UserRole.TEACHER
    assert verify_password("OriginalPassword123!", refreshed.hashed_password)

    # Duplicate execution: skips both
    res2 = seed_loadtest_users(db_session, count=2, password="NewLoadTestPassword123!", env="staging")
    assert res2 == {"created": 0, "skipped": 2}


def test_cleanup_deletes_only_seeded_student_accounts(db_session):
    seed_loadtest_users(db_session, count=2, password="LoadTestPassword123!", env="staging")

    # Add an unrelated regular student that must NOT be deleted
    unrelated = User(
        email="real_student@example.com",
        username="real_student",
        full_name="Real Student",
        hashed_password=get_password_hash("RealPass123!"),
        role=UserRole.STUDENT,
        is_onboarded=True,
        is_active=True,
    )
    db_session.add(unrelated)
    db_session.commit()

    deleted = cleanup_loadtest_users(db_session, env="staging")
    assert deleted == 2
    assert db_session.query(User).filter(User.email == "real_student@example.com").first() is not None


def test_seed_rolls_back_on_database_error():
    mock_db = MagicMock()
    mock_db.query.side_effect = SQLAlchemyError("simulated db failure")

    with pytest.raises(SQLAlchemyError):
        seed_loadtest_users(mock_db, count=1, password="LoadTestPassword123!", env="staging")

    mock_db.rollback.assert_called_once()
