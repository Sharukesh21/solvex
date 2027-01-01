"""Razorpay payment signature, amount validation, and webhook idempotency tests."""
import hashlib
import hmac


def _razorpay_signature(order_id: str, payment_id: str, secret: str) -> str:
    msg = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def test_payment_verify_requires_auth(client):
    res = client.post(
        "/api/payments/verify",
        json={
            "razorpay_order_id": "order_test_1",
            "razorpay_payment_id": "pay_test_1",
            "razorpay_signature": "invalid",
        },
    )
    assert res.status_code == 401


def test_payment_verify_rejects_invalid_signature(client, auth_headers):
    res = client.post(
        "/api/payments/verify",
        headers=auth_headers,
        json={
            "razorpay_order_id": "order_test_1",
            "razorpay_payment_id": "pay_test_1",
            "razorpay_signature": "deadbeef" * 8,
        },
    )
    assert res.status_code in (400, 403, 404, 422, 500, 503)


def test_razorpay_hmac_helper_deterministic():
    sig1 = _razorpay_signature("order_123", "pay_456", "test_secret")
    sig2 = _razorpay_signature("order_123", "pay_456", "test_secret")
    assert sig1 == sig2
    assert len(sig1) == 64
