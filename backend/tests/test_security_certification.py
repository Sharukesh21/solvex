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



def test_public_register_cannot_create_admin(client):
    """Public registration must always force STUDENT role, even if role='admin' is supplied."""
    res = client.post("/api/auth/register", json={
        "email": "attacker_admin@example.com",
        "password": "StrongPassword123!",
        "username": "attacker_admin",
        "full_name": "Attacker",
        "role": "admin",
    })
    assert res.status_code == 200
    token = res.json()["access_token"]
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["role"].lower() == "student"


def test_cookie_auth_accepted_on_protected_endpoint(client):
    """Protected endpoints must accept the HttpOnly access_token cookie."""
    client.post("/api/auth/register", json={
        "email": "cookie_user@example.com",
        "password": "StrongPassword123!",
        "username": "cookie_user",
        "full_name": "Cookie User",
    })
    login_res = client.post("/api/auth/login", data={
        "username": "cookie_user@example.com",
        "password": "StrongPassword123!",
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    me_res = client.get("/api/auth/me", cookies={"access_token": token})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "cookie_user@example.com"


def test_csrf_enforced_on_cookie_state_changing_requests(client):
    """Cookie-authenticated state-changing requests must fail without matching X-CSRF-Token."""
    client.post("/api/auth/register", json={
        "email": "csrf_user@example.com",
        "password": "StrongPassword123!",
        "username": "csrf_user",
        "full_name": "CSRF User",
    })
    login_res = client.post("/api/auth/login", data={
        "username": "csrf_user@example.com",
        "password": "StrongPassword123!",
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    csrf_token = login_res.cookies.get("csrf_token") or "test-csrf-token"

    # Missing X-CSRF-Token header -> 403
    res_no_csrf = client.post(
        "/api/chat/",
        json={"message": "What is Newton's second law?", "mode": "learn", "class_level": 11},
        cookies={"access_token": token, "csrf_token": csrf_token},
    )
    assert res_no_csrf.status_code == 403

    # Mismatched X-CSRF-Token header -> 403
    res_bad_csrf = client.post(
        "/api/chat/",
        json={"message": "What is Newton's second law?", "mode": "learn", "class_level": 11},
        cookies={"access_token": token, "csrf_token": csrf_token},
        headers={"X-CSRF-Token": "wrong-token"},
    )
    assert res_bad_csrf.status_code == 403


def test_logout_revokes_jwt_token(client):
    """After /api/auth/logout, the revoked JWT must be rejected on protected endpoints."""
    client.post("/api/auth/register", json={
        "email": "logout_revoke@example.com",
        "password": "StrongPassword123!",
        "username": "logout_revoke",
        "full_name": "Logout Revoke",
    })
    login_res = client.post("/api/auth/login", data={
        "username": "logout_revoke@example.com",
        "password": "StrongPassword123!",
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_jwt_revocation_fails_closed_in_production_without_redis(monkeypatch):
    from backend.auth.security import revoke_token, is_token_revoked
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.delenv("REDIS_URL", raising=False)
    import pytest
    with pytest.raises(RuntimeError):
        revoke_token("dummy.jwt.token")
    assert is_token_revoked("dummy.jwt.token") is True


def test_jwt_revocation_works_in_development_without_redis(monkeypatch):
    from backend.auth.security import revoke_token, is_token_revoked, create_access_token
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.delenv("REDIS_URL", raising=False)
    tok = create_access_token("00000000-0000-0000-0000-000000000001")
    assert is_token_revoked(tok) is False
    revoke_token(tok)
    assert is_token_revoked(tok) is True
