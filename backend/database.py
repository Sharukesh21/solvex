import os
import logging
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool, QueuePool
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# ─── Load environment ────────────────────────────────────────────────────────
_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
load_dotenv(_env_path, override=False)

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
DATABASE_URL = os.getenv("DATABASE_URL", "")
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQLITE_URL = f"sqlite:///{os.path.join(BASE_DIR, 'antigravity.db')}"

IS_PRODUCTION = ENVIRONMENT in ("production", "prod", "staging")

# ─── Production hard-block: refuse SQLite in production ─────────────────────
USE_LOCAL_SQLITE = os.getenv("USE_LOCAL_SQLITE", "true").lower() == "true"
if IS_PRODUCTION and USE_LOCAL_SQLITE:
    logger.warning(
        "USE_LOCAL_SQLITE=true detected in a production environment. "
        "Overriding to PostgreSQL. Set USE_LOCAL_SQLITE=false and provide DATABASE_URL."
    )
    USE_LOCAL_SQLITE = False

def _is_valid_postgres_url(url: str) -> bool:
    return bool(url) and (
        url.startswith("postgresql://")
        or url.startswith("postgresql+")
        or url.startswith("postgres://")
    )

if IS_PRODUCTION and not _is_valid_postgres_url(DATABASE_URL):
    raise RuntimeError(
        "FATAL: Missing or invalid PostgreSQL DATABASE_URL in production environment. "
        "Set a valid postgresql:// (or postgresql+psycopg2://) DATABASE_URL."
    )

engine = None

# ─── PostgreSQL path ─────────────────────────────────────────────────────────
if not USE_LOCAL_SQLITE and _is_valid_postgres_url(DATABASE_URL):
    try:
        # Supabase / pgbouncer transaction-pooler URL (port 6543) → use NullPool
        # so each request gets a fresh server-side connection — avoids prepared-statement
        # conflicts in pgbouncer transaction mode.
        is_transaction_pooler = (
            "pooler.supabase.com" in DATABASE_URL
            or ":6543" in DATABASE_URL
            or os.getenv("DB_TRANSACTION_POOLER", "false").lower() == "true"
        )

        connect_args: dict = {"connect_timeout": 10}
        # Require SSL for any remote host unless sslmode is explicitly set in DATABASE_URL
        if "sslmode=" not in DATABASE_URL and "localhost" not in DATABASE_URL and "127.0.0.1" not in DATABASE_URL:
            connect_args["sslmode"] = "require"

        if is_transaction_pooler:
            # NullPool: no server-side connection pooling — pgbouncer handles it
            candidate_engine = create_engine(
                DATABASE_URL,
                poolclass=NullPool,
                connect_args=connect_args,
                echo=False,
            )
        else:
            # QueuePool: SQLAlchemy manages a pool of persistent connections
            candidate_engine = create_engine(
                DATABASE_URL,
                poolclass=QueuePool,
                pool_size=int(os.getenv("DB_POOL_SIZE", "10")),
                max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "20")),
                pool_timeout=30,
                pool_recycle=1800,       # recycle connections every 30 min
                pool_pre_ping=True,      # discard stale connections automatically
                connect_args=connect_args,
                echo=False,
            )

        # Verify the connection is alive before committing
        with candidate_engine.connect() as conn:
            conn.execute(text("SELECT 1"))

        engine = candidate_engine
        logger.info(
            "✅ PostgreSQL connected (%s pool, pooler=%s).",
            "NullPool" if is_transaction_pooler else "QueuePool",
            is_transaction_pooler,
        )
    except Exception as exc:
        if ENVIRONMENT in ("production", "prod", "staging"):
            # In production, a missing DB is fatal — crash fast so the health check fails
            # and the orchestrator restarts or alerts rather than silently degrading.
            raise RuntimeError(
                f"FATAL: Cannot connect to PostgreSQL in production environment. "
                f"Check DATABASE_URL and network access. Error: {exc}"
            ) from exc
        logger.warning(
            "⚠️  PostgreSQL connection failed (%s). Falling back to SQLite for development.", exc
        )

# ─── SQLite fallback (development only) ──────────────────────────────────────
if engine is None:
    if IS_PRODUCTION:
        raise RuntimeError("FATAL: Refusing to start with SQLite fallback in production.")
    engine = create_engine(
        SQLITE_URL,
        connect_args={"check_same_thread": False},
        # Enable WAL mode for better concurrent read throughput in dev
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_conn, _connection_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA synchronous=NORMAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    logger.info("⚠️  Using local SQLite database (development only): %s", SQLITE_URL)

# ─── Session factory ─────────────────────────────────────────────────────────
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """FastAPI dependency — yields a database session and closes it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
