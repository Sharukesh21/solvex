"""Phase 2: WebSocket Ticket Concurrency, Single-Use & Authorization Tests."""
from concurrent.futures import ThreadPoolExecutor
from backend.auth.ws_tickets import issue_ws_ticket, consume_ws_ticket


def test_ws_ticket_concurrent_single_use():
    """Only one concurrent consumer may succeed for a given single-use ticket."""
    ticket = issue_ws_ticket("concurrent-user-1")
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(consume_ws_ticket, [ticket] * 8))
    winners = [r for r in results if r is not None]
    assert winners == ["concurrent-user-1"]


def test_ws_ticket_empty_or_tampered_rejected():
    assert consume_ws_ticket("") is None
    assert consume_ws_ticket("tampered-ticket-xyz") is None
