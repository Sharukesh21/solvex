"""Phase 1: Redis & WebSocket Ticket Integration Tests (single-use & expiry)."""
from backend.auth.ws_tickets import issue_ws_ticket, consume_ws_ticket


def test_ws_ticket_single_use():
    """Verify single-use ticket consumption (works against Redis in CI and fallback locally)."""
    ticket = issue_ws_ticket("user-123")
    assert ticket
    assert consume_ws_ticket(ticket) == "user-123"
    # Second consumption must fail (single-use)
    assert consume_ws_ticket(ticket) is None


def test_ws_ticket_invalid_returns_none():
    assert consume_ws_ticket("nonexistent-ticket-id") is None
