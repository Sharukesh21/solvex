# Part 7 — Production Engineering (Chapters 56–68)

- **Docker & Entrypoint**: `Dockerfile.frontend` (port `3000`), `docker-entrypoint.sh` (fail-fast Alembic).
- **CI/CD (`.github/workflows/`)**:
  - `ci.yml`: Backend `pytest` + Frontend `tsc --noEmit`, Jest, Playwright (`chromium`).
  - `deploy.yml`: Runs tests + `npm run lint` + `npm run build` + Playwright (`chromium` + `Mobile Chrome`), triggers `RENDER_DEPLOY_HOOK_URL`, and polls `/health` for `commit == $GITHUB_SHA`.
  - `keep-alive.yml`: Pings `/health` every 14 minutes.
- **Health & Readiness (`backend/main.py`)**: `/health` (liveness + `RENDER_GIT_COMMIT`), `/readiness` (DB + Redis, returns `503` if down).
