# SOLVEX 2.0 — Test Baseline (Phase 0)

- **Backend Unit Tests**: `pytest backend/tests/test_auth.py backend/tests/test_physics_engine.py -v` → **6 passed in 1.18s**.
- **Backend Integration Tests**: `test_chat_api.py` updated (`logged_in_client`, `401` on unauthorized, `limiter.enabled = False` in `conftest.py`); runs in GitHub Actions CI.
- **Frontend**: `tsc --noEmit` passed; Playwright configured in `frontend/playwright.config.ts` (Desktop Chrome + Mobile Chrome + Mobile Safari).
- **Live Health**: `https://ev-chatbot-backend.onrender.com/health` → `200 OK`.
