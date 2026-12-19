"""Security Certification Tests: Auth, RBAC, Token Tampering, and Health Probes."""
from fastapi.testclient import TestClient
from main import app
from auth.security import create_access_token

client = TestClient(app)


def test_protected_endpoints_require_auth():
    for path in ("/api/auth/me", "/api/admin/users"):
        res = client.get(path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"


def test_tampered_jwt_rejected():
    res = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert res.status_code == 401


def test_student_cannot_access_admin_endpoints():
    token = create_access_token(subject="student@example.com")
    res = client.get("/api/admin/users", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code in (401, 403)


def test_health_endpoint_accessible():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json().get("status") == "ok"
