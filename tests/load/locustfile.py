"""Staging Load & Stress Test Suite (Locust) — Separated Tagged Workloads.

Usage:
  locust -f tests/load/locustfile.py --headless -u 50 -r 10 -t 30s --host http://127.0.0.1:8002 --csv=locust_results --html=locust_report.html
"""
import os
from locust import HttpUser, task, between, tag


class InfraUser(HttpUser):
    """Infrastructure health & readiness probes."""
    wait_time = between(0.5, 1.5)

    @tag("infra")
    @task(3)
    def health_check(self):
        self.client.get("/health")

    @tag("infra")
    @task(2)
    def readiness_check(self):
        self.client.get("/readiness")


class AuthenticatedStudentUser(HttpUser):
    """Authenticated EV student workflow (login, chat history, physics)."""
    wait_time = between(1, 3)
    token: str | None = None

    def on_start(self):
        email = os.getenv("LOADTEST_EMAIL", "loadtest@example.com")
        password = os.getenv("LOADTEST_PASSWORD", "LoadTestPassword123!")
        res = self.client.post(
            "/api/auth/login",
            data={"username": email, "password": password},
            name="/api/auth/login",
        )
        if res.status_code == 200:
            self.token = res.json().get("access_token")

    @tag("auth", "history")
    @task(2)
    def get_me(self):
        if not self.token:
            return
        self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {self.token}"},
            name="/api/auth/me",
        )

    @tag("chat")
    @task(2)
    def get_chat_sessions(self):
        if not self.token:
            return
        self.client.get(
            "/api/chat-history/sessions",
            headers={"Authorization": f"Bearer {self.token}"},
            name="/api/chat-history/sessions",
        )

    @tag("ws")
    @task(1)
    def request_ws_ticket(self):
        if not self.token:
            return
        self.client.post(
            "/api/auth/ws-ticket",
            headers={"Authorization": f"Bearer {self.token}"},
            name="/api/auth/ws-ticket",
        )

    @tag("ai_chat")
    @task(1)
    def send_physics_chat(self):
        if not self.token:
            return
        self.client.post(
            "/api/chat",
            headers={"Authorization": f"Bearer {self.token}"},
            json={
                "message": "What is Newton's second law?",
                "mode": "learn",
                "student_class": 10,
                "language": "english",
            },
            name="/api/chat",
        )
