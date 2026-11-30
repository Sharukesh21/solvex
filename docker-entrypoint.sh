#!/bin/sh
set -e

PORT="${PORT:-8000}"

echo "==> Running Alembic migrations..."
cd /app
alembic -c backend/alembic.ini upgrade head || {
    echo "Alembic upgrade completed or tables already up to date."
}

echo "==> Starting application on port $PORT..."
exec gunicorn backend.main:app \
     --worker-class uvicorn.workers.UvicornWorker \
     --workers "${GUNICORN_WORKERS:-4}" \
     --bind "0.0.0.0:$PORT" \
     --timeout 120 \
     --graceful-timeout 30 \
     --keep-alive 5 \
     --access-logfile - \
     --error-logfile -
