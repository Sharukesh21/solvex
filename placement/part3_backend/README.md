# Part 3 — Backend (Chapters 20–32)

- **Ch 20–24 (Python, FastAPI, REST, Pydantic)**: Async/sync handlers, Pydantic request/response schemas (`ChatRequest`, `StepValidationResponse`, `StudentMemoryUpdate`), HTTP status codes (`200`, `400`, `401`, `429`, `500`, `503`).
- **Ch 25–28 (Services, Auth, Authz, Middleware)**:
  - `backend/auth/security.py`: bcrypt password hashing, HS256 JWTs, `SECRET_KEY` enforced in production.
  - `backend/api/deps.py`: `get_current_user` + role checks (`student`, `teacher`, `admin`).
  - `backend/main.py`: `CORSMiddleware`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `audit.py`.
- **Ch 29–32 (WebSockets, SSE, Background & Errors)**:
  - `ws_tickets.py`: 30s single-use Redis (`GETDEL`) WebSocket tickets (fails closed in production).
  - `chat.py`: `StreamingResponse` SSE (`20/minute` rate limit via `slowapi`).
