"""Security Certification Tests: Auth, RBAC, Token Tampering, and Health Probes."""
from backend.models.user import User
from backend.auth.security import create_access_token, get_password_hash


def test_protected_endpoints_require_auth(client):
    for path in ("/api/auth/me", "/api/admin/users"):
        res = client.get(path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"


def test_tampered_jwt_rejected(client):
    res = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert res.status_code == 401


def test_student_forbidden_and_admin_allowed_on_admin_endpoints(client, db_session):
    student = User(
        email="rbac_student@example.com",
        username="rbac_student",
        hashed_password=get_password_hash("StudentPass123!"),
        role="student",
        is_active=True,
    )
    admin = User(
        email="rbac_admin@example.com",
        username="rbac_admin",
        hashed_password=get_password_hash("AdminPass123!"),
        role="admin",
        is_active=True,
    )
    db_session.add_all([student, admin])
    db_session.commit()
    db_session.refresh(student)
    db_session.refresh(admin)

    student_token = create_access_token(subject=str(student.id))
    admin_token = create_access_token(subject=str(admin.id))

    student_res = client.get("/api/admin/users", headers={"Authorization": f"Bearer {student_token}"})
    assert student_res.status_code == 403

    admin_res = client.get("/api/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_res.status_code == 200


def test_health_endpoint_accessible(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json().get("status") == "ok"


def test_sql_injection_login_rejected(client):
    res = client.post(
        "/api/auth/login",
        data={"username": "' OR '1'='1", "password": "' OR '1'='1"},
    )
    assert res.status_code in (400, 401, 422)


def test_xss_payload_in_register_does_not_execute(client):
    res = client.post(
        "/api/auth/register",
        json={
            "email": "xss_test@example.com",
            "password": "StrongPassword123!",
            "username": "<script>alert(1)</script>",
        },
    )
    assert res.status_code in (200, 400, 422)
    if res.status_code == 200:
        assert "<script>" not in res.text or res.headers.get("content-type", "").startswith("application/json")

