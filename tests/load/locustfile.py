"""Staging Load & Stress Test Suite (Locust) — 10, 50, 100, 250 concurrent users."""
from locust import HttpUser, task, between


class EVStudentUser(HttpUser):
    wait_time = between(1, 3)

    @task(3)
    def health_check(self):
        self.client.get("/health")

    @task(2)
    def readiness_check(self):
        self.client.get("/readiness")

    @task(1)
    def login_attempt(self):
        self.client.post(
            "/api/auth/login",
            data={"username": "loadtest@example.com", "password": "LoadTestPassword123!"},
        )
