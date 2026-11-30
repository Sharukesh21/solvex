"""
Alembic Migration Environment — SOLVEX
========================================
FIX: Connected `target_metadata` to the actual SQLAlchemy Base so that
`alembic revision --autogenerate` correctly detects schema changes.

FIX: DATABASE_URL is read from the environment variable (same source as
backend/database.py) so Alembic uses the production database, not a
hard-coded SQLite path.

Usage:
  # Generate a new migration after model changes:
  cd backend && alembic revision --autogenerate -m "describe_change"

  # Apply all pending migrations:
  cd backend && alembic upgrade head

  # Roll back one step:
  cd backend && alembic downgrade -1
"""

import os
import sys

# Ensure project root is in sys.path when running alembic from backend directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

# Alembic Config object
config = context.config

# Set up logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ──────────────────────────────────────────────────────────────────────────────
# FIX: Import Base and all model modules so that their metadata is registered.
# ──────────────────────────────────────────────────────────────────────────────
from backend.database import Base  # noqa: E402

import backend.models.user        # noqa: F401
import backend.models.content     # noqa: F401
import backend.models.study       # noqa: F401
import backend.models.tracking    # noqa: F401
import backend.models.ecosystem   # noqa: F401

target_metadata = Base.metadata

# ──────────────────────────────────────────────────────────────────────────────
# FIX: Read DATABASE_URL from environment (same as backend/database.py).
# Override the sqlalchemy.url in alembic.ini so the same env var is used.
# ──────────────────────────────────────────────────────────────────────────────
DATABASE_URL = os.getenv("DATABASE_URL")
if DATABASE_URL:
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
    config.set_main_option("sqlalchemy.url", DATABASE_URL)
else:
    # Safe fallback if no DATABASE_URL provided (e.g. local sqlite)
    sqlite_db_path = os.path.join(BASE_DIR, "antigravity.db")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{sqlite_db_path}")


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (generates SQL script)."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        render_as_batch=True,  # Enables batch mode for SQLite ALTER support
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode (direct DB connection)."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,  # detect column type changes
            render_as_batch=True,  # Enables batch mode for SQLite ALTER support
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
