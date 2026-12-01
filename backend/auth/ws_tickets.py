"""
Short-lived, single-use WebSocket authentication tickets.
Replaces passing long-lived JWTs in WebSocket URL query parameters.
"""
import secrets
import time
from typing import Dict, Optional, Tuple

# ticket -> (user_id, expires_at_epoch)
_WS_TICKETS: Dict[str, Tuple[str, float]] = {}
_TICKET_TTL_SECONDS = 30.0


def issue_ws_ticket(user_id: str) -> str:
    now = time.time()
    # Prune expired tickets
    expired = [k for k, (_, exp) in _WS_TICKETS.items() if exp <= now]
    for k in expired:
        _WS_TICKETS.pop(k, None)

    ticket = secrets.token_urlsafe(32)
    _WS_TICKETS[ticket] = (str(user_id), now + _TICKET_TTL_SECONDS)
    return ticket


def consume_ws_ticket(ticket: str) -> Optional[str]:
    if not ticket:
        return None
    entry = _WS_TICKETS.pop(ticket, None)
    if not entry:
        return None
    user_id, expires_at = entry
    if time.time() > expires_at:
        return None
    return user_id
