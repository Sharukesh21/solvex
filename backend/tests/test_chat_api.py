import pytest
from unittest.mock import patch
from backend.models.user import User

@pytest.fixture
def logged_in_client(client, db_session):
    # Register & Login
    client.post(
        "/api/auth/register",
        json={
            "email": "chatuser@example.com",
            "password": "chatpassword",
            "username": "chatuser",
            "full_name": "Chat User"
        },
    )
    login_resp = client.post(
        "/api/auth/login",
        data={"username": "chatuser@example.com", "password": "chatpassword"},
    )
    token = login_resp.json()["access_token"]
    
    # Store token on client for easy testing
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client

@patch("backend.api.routes.chat.generate_answer")
def test_chat_public_access(mock_generate_answer, client):
    mock_generate_answer.return_value = {
        "answer": "Force is mass times acceleration.",
        "sources": [],
        "mode": "learn",
        "student_class": 11,
        "retrieved_chunks": 1,
    }
    response = client.post("/api/chat", json={"message": "What is force?"})
    assert response.status_code == 200
    assert "answer" in response.json()

@patch("backend.api.routes.chat.generate_answer")
def test_chat_valid_mode(mock_generate_answer, client):
    # Setup mock
    mock_generate_answer.return_value = {
        "answer": "Force is mass times acceleration.",
        "sources": [{"Chapter": "Dynamics"}],
        "mode": "learn",
        "student_class": 11,
        "retrieved_chunks": 3
    }
    
    response = client.post(
        "/api/chat",
        json={
            "message": "What is force?",
            "mode": "learn",
            "student_class": 11
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["answer"] == "Force is mass times acceleration."
    assert data["mode"] == "learn"
    assert data["student_class"] == 11
    
def test_chat_invalid_class(client):
    response = client.post(
        "/api/chat",
        json={
            "message": "What is force?",
            "mode": "learn",
            "student_class": 5 # Not 9, 10, 11, 12
        }
    )
    assert response.status_code == 400
    assert "Only Class 9, 10, 11, 12 are supported" in response.json()["detail"]
