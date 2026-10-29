"""Audit logging middleware — records API requests and latency."""
import logging
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

audit_logger = logging.getLogger("audit")

class AuditLogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start = time.time()
        response = await call_next(request)
        duration = round((time.time() - start) * 1000, 2)
        
        # Log all /api requests
        if request.url.path.startswith("/api/"):
            client_ip = request.client.host if request.client else "unknown"
            audit_logger.info(
                f"method={request.method} path={request.url.path} "
                f"status={response.status_code} duration_ms={duration} ip={client_ip}"
            )
        return response
