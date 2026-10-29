from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database.postgres.models import Base

# Typically this would be loaded from env vars
SQLALCHEMY_DATABASE_URL = "sqlite:///./sql_app.db" # Using SQLite for testing before PostgreSQL is fully provisioned

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
