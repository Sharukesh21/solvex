import os

os.environ["TESTING"] = "true"
os.environ["USE_LOCAL_SQLITE"] = "true"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.main import app
from backend.database import Base, get_db
from backend.core.limiter import limiter

limiter.enabled = False

# SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    # Create the tables
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        # Drop the tables after the test
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    # Clear overrides
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def auth_headers(client):
    """Register and login a test user, returning auth headers."""
    client.post("/api/auth/register", json={
        "email": "testuser@example.com",
        "password": "TestPass123!",
        "username": "testuser",
        "full_name": "Test User",
        "role": "student",
    })
    login_resp = client.post("/api/auth/login", data={
        "username": "testuser@example.com",
        "password": "TestPass123!",
    })
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
