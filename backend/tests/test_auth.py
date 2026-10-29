import pytest
from backend.auth.security import verify_password, get_password_hash, create_access_token

def test_password_hashing():
    password = "supersecretpassword123"
    hashed = get_password_hash(password)
    
    assert hashed != password
    assert verify_password(password, hashed) == True
    assert verify_password("wrongpassword", hashed) == False

def test_create_access_token():
    subject = "user123"
    token = create_access_token(subject)
    
    assert isinstance(token, str)
    assert len(token) > 20
