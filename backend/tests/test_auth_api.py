import pytest
from backend.models.user import User

def test_register_user(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "test@example.com",
            "password": "password123",
            "username": "testuser",
            "full_name": "Test User",
            "role": "student",
            "student_class": 10
        },
    )
    assert response.status_code == 200
    data = response.json()
    user = data.get("user", data)
    assert user["email"] == "test@example.com"
    assert user["username"] == "testuser"
    assert "id" in user
    assert user["role"] == "student"

def test_login_user(client):
    # Register first
    client.post(
        "/api/auth/register",
        json={
            "email": "login@example.com",
            "password": "loginpassword",
            "username": "loginuser"
        },
    )
    
    # Then login
    response = client.post(
        "/api/auth/login",
        data={
            "username": "login@example.com",
            "password": "loginpassword",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

def test_get_me(client):
    # Register & Login
    client.post(
        "/api/auth/register",
        json={
            "email": "me@example.com",
            "password": "mepassword",
            "username": "meuser"
        },
    )
    login_resp = client.post(
        "/api/auth/login",
        data={"username": "me@example.com", "password": "mepassword"},
    )
    token = login_resp.json()["access_token"]
    
    # Get Me
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == "me@example.com"
