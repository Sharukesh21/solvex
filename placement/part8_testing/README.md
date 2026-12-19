# Part 8 — Testing & Production Verification (Chapters 69–78)

- **Backend (`pytest backend/tests`)**:
  - `conftest.py`: Isolates tests with `TESTING=true`, `sqlite:///:memory:`, and `limiter.enabled = False`.
  - `test_auth.py`, `test_physics_engine.py`, `test_ev_orchestrator.py`, `eval_benchmark.py` — **12/12 unit & benchmark tests passing**.
  - `test_chat_api.py`: Tests `401` on unauthorized `/api/chat`, mocked `logged_in_client`, and Classes 6–12 validation.
- **Frontend**:
  - `tsc --noEmit` (type check)
  - Jest (`--testPathIgnorePatterns=tests/`)
  - Playwright (`frontend/tests/example.spec.ts` on Desktop Chrome + Mobile Chrome + Mobile Safari).
