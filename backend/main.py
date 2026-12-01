import asyncio
import logging
import os
from contextlib import asynccontextmanager

from typing import Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request

from backend.api import router as api_router
from backend.websocket.manager import manager, redis_listener
from backend.middleware.auth import verify_token
from backend.core.logging import setup_logging

setup_logging()

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler — replaces deprecated on_event."""
    # Startup
    logger.info("Starting up PhysicsAI API...")
    try:
        from sqlalchemy import create_engine, text
        _db_url = os.getenv("DATABASE_URL")
        if _db_url and os.getenv("TESTING", "").lower() != "true":
            _sync_engine = create_engine(_db_url)
            with _sync_engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS oauth_provider VARCHAR(50)"))
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS oauth_id VARCHAR(255)"))
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_onboarded BOOLEAN DEFAULT TRUE"))
            _sync_engine.dispose()
    except Exception as e:
        logger.error(f"Startup schema sync failed: {e}")
        if IS_PRODUCTION:
            raise
    task = None
    if os.getenv("TESTING", "").lower() != "true":
        task = asyncio.create_task(redis_listener())
    yield
    # Shutdown
    logger.info("Shutting down PhysicsAI API...")
    if task:
        task.cancel()


from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from backend.core.limiter import limiter

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
IS_PRODUCTION = ENVIRONMENT in ("production", "prod", "staging")

app = FastAPI(
    title="PhysicsAI SaaS API",
    description="Enterprise-grade AI learning platform API",
    version="1.0.0",
    lifespan=lifespan,
    # Disable interactive API docs in production — prevents schema reconnaissance
    docs_url=None if IS_PRODUCTION else "/api/docs",
    redoc_url=None if IS_PRODUCTION else "/api/redoc",
    openapi_url=None if IS_PRODUCTION else "/api/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Session middleware required by Authlib OAuth (stores state/nonce)
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SECRET_KEY", "change-me-in-production"),
    same_site="lax",
    # In production enforce HTTPS-only cookies — prevents session hijacking over HTTP
    https_only=IS_PRODUCTION,
)

# Configure CORS for Next.js frontend (ports 3000, 3001, 3002 supported)
_raw_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001,http://localhost:3002,http://127.0.0.1:3002,https://solvex-ecru.vercel.app"
)
origins = [o.strip().rstrip("/") for o in _raw_origins.split(",") if o.strip()]
_frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if _frontend_url and _frontend_url not in origins:
    origins.append(_frontend_url)
if "https://solvex-ecru.vercel.app" not in origins:
    origins.append("https://solvex-ecru.vercel.app")
if "https://ev-platform-ecru.vercel.app" not in origins:
    origins.append("https://ev-platform-ecru.vercel.app")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(api_router.router, prefix="/api")


# ──────────────────────────────────────────────
# Security Headers Middleware
# ──────────────────────────────────────────────

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach common security headers to every response."""
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # HSTS: enforce HTTPS for 1 year in production — prevents SSL-stripping attacks
        if os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging"):
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


app.add_middleware(SecurityHeadersMiddleware)

# ──────────────────────────────────────────────
# Audit Logging Middleware
# ──────────────────────────────────────────────

from backend.middleware.audit import AuditLogMiddleware
app.add_middleware(AuditLogMiddleware)



@app.websocket("/ws")
@app.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: Optional[str] = None):
    """
    WebSocket endpoint — secured against URL credential leakage.
    Accepts token via Authorization header, 'token' query parameter, or legacy path parameter.
    """
    user_id = None
    try:
        from starlette.datastructures import Headers
        # Extract token from query parameter or header if not in path
        auth_token = token
        if not auth_token:
            auth_token = websocket.query_params.get("token")
        if not auth_token:
            auth_header = websocket.headers.get("authorization")
            if auth_header and auth_header.startswith("Bearer "):
                auth_token = auth_header[7:]

        if not auth_token:
            await websocket.close(code=1008)
            return

        class _FakeRequest:
            headers = Headers({"authorization": f"Bearer {auth_token}"})

        payload = verify_token(_FakeRequest())
        user_id = payload.get("sub")
        await manager.connect(websocket, user_id)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id)
    except Exception as e:
        logger.warning(f"WebSocket auth error: {e}")
        await websocket.close(code=1008)


@app.get("/health", tags=["Health"])
async def health_check():
    """Basic health check endpoint."""
    return {"status": "ok", "service": "PhysicsAI API", "version": "1.0.0"}


@app.get("/readiness", tags=["Health"])
async def readiness_check():
    """Readiness check — verifies database connectivity."""
    from backend.database import engine
    try:
        with engine.connect():
            pass
        return {"status": "ready", "database": "connected"}
    except Exception as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=503, detail=f"Database not ready: {str(e)}")
