# SOLVEX / EV — Production Operations & Recovery Runbook

## 1. PostgreSQL Backup & Restore
- **Manual Backup:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file="ev_backup_$(date +%Y%m%d_%H%M%S).dump"
  ```
- **Restore:**
  ```bash
  pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" ev_backup_YYYYMMDD_HHMMSS.dump
  ```

## 2. Database Migration & Rollback (Alembic)
- **Apply migrations:** `alembic upgrade head`
- **Rollback last migration:** `alembic downgrade -1`

## 3. Redis Outage Fallback
- Rate limiting and WebSocket single-use tickets degrade gracefully when Redis is unavailable; verify `/readiness` and Render/Redis logs before re-enabling traffic.

## 4. Release & Rollback Verification
1. Confirm GitHub Actions `ci.yml` and `deploy.yml` pass (`npm run lint`, `tsc --noEmit`, `npm run build`, `pytest backend/tests`, `docker compose build`).
2. Verify `/health` returns `200 {"status": "ok"}` on the deployed backend.
3. If a release regresses, roll back to the previous Render deploy / Vercel deployment from the respective dashboard.
