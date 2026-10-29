from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os

# Using SQLite for local dev fallback if POSTGRES_URL isn't set, as discussed in Phase 5 Hybrid model
SQLALCHEMY_DATABASE_URL = os.getenv("POSTGRES_URL", "sqlite:///./physicsai.db")

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False} if "sqlite" in SQLALCHEMY_DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
