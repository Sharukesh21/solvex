"""
Short-lived, single-use WebSocket authentication tickets.
Uses Redis (GETDEL) when REDIS_URL is configured for atomic cross-worker
single-use enforcement, and falls back to 30-second HMAC-signed tickets
(verifiable by any Gunicorn worker) when Redis is unavailable.
"""
import os
import secrets
import time
from typing import Optional, Set

from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

_TICKET_TTL_SECONDS = 30
_CONSUMED_LOCAL: Set[str] = set()


def _get_redis():
    redis_url = os.getenv("REDIS_URL")
    if not redis_url:
        return None
    try:
        import redis
        client = redis.from_url(redis_url, decode_responses=True, socket_connect_timeout=1)
        client.ping()
        return client
    except Exception:
        return None


def _get_serializer() -> URLSafeTimedSerializer:
    secret = os.getenv("SECRET_KEY") or "dev-only-insecure-secret-key-change-in-production-2025"
    return URLSafeTimedSerializer(secret, salt="ws-ticket")


def issue_ws_ticket(user_id: str) -> str:
    jti = secrets.token_urlsafe(16)
    r = _get_redis()
    if r is not None:
        ticket = secrets.token_urlsafe(32)
        r.setex(f"ws_ticket:{ticket}", _TICKET_TTL_SECONDS, str(user_id))
        return ticket
    return _get_serializer().dumps({"sub": str(user_id), "jti": jti})


def consume_ws_ticket(ticket: str) -> Optional[str]:
    if not ticket:
        return None
    r = _get_redis()
    if r is not None:
        key = f"ws_ticket:{ticket}"
        user_id = r.getdel(key)
        return str(user_id) if user_id else None

    try:
        data = _get_serializer().loads(ticket, max_age=_TICKET_TTL_SECONDS)
        jti = data.get("jti")
        if not jti or jti in _CONSUMED_LOCAL:
            return None
        _CONSUMED_LOCAL.add(jti)
        if len(_CONSUMED_LOCAL) > 10000:
            _CONSUMED_LOCAL.clear()
        return str(data.get("sub")) if data.get("sub") else None
    except (BadSignature, SignatureExpired):
        return None
