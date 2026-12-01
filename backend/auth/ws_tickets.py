"""
Short-lived, single-use WebSocket authentication tickets.
In production, Redis (GETDEL / SETEX) is mandatory for atomic cross-worker
single-use enforcement; if Redis is unavailable, ticket issuance/consumption
fails closed. In local dev/testing, an in-memory store is used.
"""
import os
import secrets
import time
from typing import Dict, Optional, Tuple

_TICKET_TTL_SECONDS = 30
_DEV_TICKETS: Dict[str, Tuple[str, float]] = {}


def _is_production() -> bool:
    return os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging")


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


def issue_ws_ticket(user_id: str) -> str:
    r = _get_redis()
    if r is not None:
        ticket = secrets.token_urlsafe(32)
        r.setex(f"ws_ticket:{ticket}", _TICKET_TTL_SECONDS, str(user_id))
        return ticket

    if _is_production():
        raise RuntimeError("Redis is required for WebSocket ticket issuance in production.")

    now = time.time()
    for k in [k for k, (_, exp) in _DEV_TICKETS.items() if exp <= now]:
        _DEV_TICKETS.pop(k, None)
    ticket = secrets.token_urlsafe(32)
    _DEV_TICKETS[ticket] = (str(user_id), now + _TICKET_TTL_SECONDS)
    return ticket


def consume_ws_ticket(ticket: str) -> Optional[str]:
    if not ticket:
        return None
    r = _get_redis()
    if r is not None:
        user_id = r.getdel(f"ws_ticket:{ticket}")
        return str(user_id) if user_id else None

    if _is_production():
        return None

    entry = _DEV_TICKETS.pop(ticket, None)
    if not entry:
        return None
    user_id, expires_at = entry
    return str(user_id) if time.time() <= expires_at else None
