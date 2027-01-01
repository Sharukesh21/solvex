"""Idempotent staging-only load-test student account seeder & cleanup utility.

Usage:
  python -m tests.load.seed_loadtest_users [--count 5] [--cleanup]
"""
from __future__ import annotations

import argparse
import logging
import os
import sys
from typing import Callable, Iterable, Optional

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from backend.auth.security import get_password_hash
from backend.database import SessionLocal
from backend.models.user import User, UserRole

logger = logging.getLogger(__name__)

LOADTEST_EMAIL_PREFIX = os.getenv("LOADTEST_EMAIL_PREFIX", "loadtest_student_")
LOADTEST_EMAIL_DOMAIN = os.getenv("LOADTEST_EMAIL_DOMAIN", "staging.solvex.local")
LOADTEST_USERNAME_PREFIX = os.getenv("LOADTEST_USERNAME_PREFIX", "loadtest_student_")
LOADTEST_BOARD = os.getenv("LOADTEST_BOARD", "Tamil Nadu State Board")
LOADTEST_CLASS = int(os.getenv("LOADTEST_CLASS", "11"))


def assert_non_production_environment(env: Optional[str] = None) -> None:
    """Refuse to run in production environments."""
    current = (env if env is not None else os.getenv("ENVIRONMENT", "development")).strip().lower()
    if current in ("production", "prod"):
        raise RuntimeError(
            f"Refusing to run load-test user seeding in '{current}' environment."
        )


def _build_account_spec(index: int) -> tuple[str, str]:
    email = f"{LOADTEST_EMAIL_PREFIX}{index}@{LOADTEST_EMAIL_DOMAIN}"
    username = f"{LOADTEST_USERNAME_PREFIX}{index}"
    return email, username


def seed_loadtest_users(
    db: Session,
    count: int = 1,
    password: Optional[str] = None,
    env: Optional[str] = None,
) -> dict[str, int]:
    """Idempotently create staging load-test student accounts without overwriting existing users."""
    assert_non_production_environment(env)

    resolved_password = password if password is not None else os.getenv("LOADTEST_PASSWORD", "")
    if not resolved_password:
        raise ValueError("LOADTEST_PASSWORD environment variable must be set.")

    created = 0
    skipped = 0
    hashed_pw = get_password_hash(resolved_password)

    try:
        for idx in range(1, count + 1):
            email, username = _build_account_spec(idx)
            existing = (
                db.query(User)
                .filter((User.email == email) | (User.username == username))
                .first()
            )
            if existing is not None:
                skipped += 1
                continue

            user = User(
                email=email,
                username=username,
                full_name=f"Load Test Student {idx}",
                hashed_password=hashed_pw,
                role=UserRole.STUDENT,
                is_onboarded=True,
                board=LOADTEST_BOARD,
                student_class=LOADTEST_CLASS,
                is_active=True,
            )
            db.add(user)
            created += 1

        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Database error while seeding load-test users: %s", type(exc).__name__)
        raise

    logger.info("Load-test user seeding complete: created=%d skipped=%d", created, skipped)
    return {"created": created, "skipped": skipped}


def cleanup_loadtest_users(
    db: Session,
    env: Optional[str] = None,
) -> int:
    """Safely delete only student accounts created by this seeder."""
    assert_non_production_environment(env)

    try:
        targets = (
            db.query(User)
            .filter(
                User.email.like(f"{LOADTEST_EMAIL_PREFIX}%@{LOADTEST_EMAIL_DOMAIN}"),
                User.username.like(f"{LOADTEST_USERNAME_PREFIX}%"),
                User.full_name.like("Load Test Student %"),
                User.role == UserRole.STUDENT,
            )
            .all()
        )
        deleted = len(targets)
        for user in targets:
            db.delete(user)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Database error while cleaning up load-test users: %s", type(exc).__name__)
        raise

    logger.info("Load-test user cleanup complete: deleted=%d", deleted)
    return deleted


def main(argv: Optional[Iterable[str]] = None, session_factory: Callable[[], Session] = SessionLocal) -> int:
    parser = argparse.ArgumentParser(description="Seed or clean up staging load-test student accounts.")
    parser.add_argument("--count", type=int, default=5, help="Number of load-test student accounts to seed.")
    parser.add_argument("--cleanup", action="store_true", help="Remove only accounts created by this script.")
    args = parser.parse_args(list(argv) if argv is not None else None)

    db = session_factory()
    try:
        if args.cleanup:
            cleanup_loadtest_users(db)
        else:
            seed_loadtest_users(db, count=args.count)
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    sys.exit(main())
