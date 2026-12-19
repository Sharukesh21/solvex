# Chapter 02 — Software Engineering Foundations
*(Part 1 · Beginner → Intermediate)*

## 1. Beginner Explanation
- **Client–Server Architecture**: The **client** (your browser running Next.js) requests data or actions; the **server** (FastAPI on Render) processes them and returns responses.
- **Monolith vs Modular Architecture**: EV is a **modular monolith** — one FastAPI service organized into clean layers (`routes/`, `services/`, `repositories/`, `models/`, `ai/`).

## 2. Why EV Needs It
Separating routes, business logic, and database queries means you can fix a database query in `repositories/` or upgrade an AI prompt in `ai/` without breaking the HTTP API contract.

## 3. Actual Source Code
- `backend/main.py` — FastAPI app, middleware, `/health`, `/readiness`, `/ws`.
- `backend/api/router.py` — mounts all 24 route modules under `/api`.
- `backend/services/` & `backend/repositories/` — business logic and SQLAlchemy queries.

## 4. Interview Questions
1. **Why use a modular monolith instead of microservices for EV?** — Lower operational overhead, shared transactions, faster debugging, and easy to split later if needed.
2. **What is the difference between a route handler and a service?** — Route handlers parse HTTP/auth/validation; services implement business logic.
