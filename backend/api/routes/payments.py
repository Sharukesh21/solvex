import os
import hmac
import hashlib
import logging
from datetime import datetime, timedelta
from typing import Optional
import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.payments import Subscription, PaymentOrder

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Subscription & Razorpay"])

PLAN_AMOUNTS_PAISE = {
    "PRO_MONTHLY": 29900,   # ₹299
    "PRO_ANNUAL": 249900,   # ₹2499
}


def _get_razorpay_credentials() -> tuple[str, str]:
    key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    if not key_id or not key_secret or key_id.startswith("rzp_test_placeholder") or key_secret == "mock_secret":
        raise HTTPException(
            status_code=503,
            detail="Payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
        )
    return key_id, key_secret


def _activate_subscription(db: Session, user_id, plan_tier: str) -> Subscription:
    sub = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    if not sub:
        sub = Subscription(user_id=user_id)
        db.add(sub)

    days = 365 if plan_tier == "PRO_ANNUAL" else 30
    now = datetime.utcnow()
    base_time = sub.current_period_end if (sub.current_period_end and sub.current_period_end > now) else now
    sub.plan = plan_tier
    sub.status = "ACTIVE"
    sub.current_period_end = base_time + timedelta(days=days)
    return sub


class OrderCreateRequest(BaseModel):
    plan_tier: str  # "PRO_MONTHLY", "PRO_ANNUAL"


class PaymentVerifyRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str


@router.get("/plans")
def get_pricing_plans():
    return [
        {
            "id": "FREE",
            "name": "Community & Academic Tier",
            "price": 0,
            "period": "Forever Free",
            "features": [
                "AI Socratic Physics Mentorship",
                "Virtual 2D Physics Laboratory Experiments",
                "Bilingual Video Library",
            ],
        },
        {
            "id": "PRO_MONTHLY",
            "name": "Pro Monthly",
            "price": 299,
            "period": "Monthly",
            "features": [
                "Unlimited DGE Blueprint Question Paper Generator & PDF Engine",
                "Handwritten Answer Script AI Vision Grader",
                "1v1 Live Quiz Battle Arena with Dynamic ELO",
            ],
        },
        {
            "id": "PRO_ANNUAL",
            "name": "Pro Annual",
            "price": 2499,
            "period": "Yearly",
            "features": [
                "All Pro Monthly features",
                "30% annual discount",
            ],
        },
    ]


@router.get("/subscription")
def get_user_subscription(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the user's actual subscription state from the database."""
    sub = db.query(Subscription).filter(Subscription.user_id == current_user.id).first()
    if not sub:
        return {
            "status": "FREE",
            "plan": "FREE",
            "is_active": False,
            "is_pro": False,
            "current_period_end": None,
        }

    now = datetime.utcnow()
    is_not_expired = sub.current_period_end is None or sub.current_period_end > now
    is_active = sub.status == "ACTIVE" and is_not_expired
    is_pro = is_active and sub.plan in ("PRO_MONTHLY", "PRO_ANNUAL", "INSTITUTION")

    if sub.status == "ACTIVE" and not is_not_expired:
        sub.status = "EXPIRED"
        db.commit()

    return {
        "status": sub.status,
        "plan": sub.plan,
        "is_active": is_active,
        "is_pro": is_pro,
        "current_period_end": sub.current_period_end.isoformat() if sub.current_period_end else None,
    }


@router.post("/create-order")
def create_payment_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.plan_tier not in PLAN_AMOUNTS_PAISE:
        raise HTTPException(status_code=400, detail="Invalid plan_tier")

    key_id, key_secret = _get_razorpay_credentials()
    amount = PLAN_AMOUNTS_PAISE[payload.plan_tier]

    try:
        resp = httpx.post(
            "https://api.razorpay.com/v1/orders",
            auth=(key_id, key_secret),
            json={
                "amount": amount,
                "currency": "INR",
                "receipt": f"rcpt_{str(current_user.id)[:8]}_{int(datetime.utcnow().timestamp())}",
                "notes": {"user_id": str(current_user.id), "plan_tier": payload.plan_tier},
            },
            timeout=10.0,
        )
        resp.raise_for_status()
        rzp_order = resp.json()
    except httpx.HTTPError as exc:
        logger.error("Razorpay order creation failed: %s", exc)
        raise HTTPException(status_code=502, detail="Failed to create payment order with Razorpay.")

    order = PaymentOrder(
        user_id=current_user.id,
        order_id=rzp_order["id"],
        amount=rzp_order["amount"],
        currency=rzp_order["currency"],
        plan_tier=payload.plan_tier,
        status="created",
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    return {
        "order_id": order.order_id,
        "amount": order.amount,
        "currency": order.currency,
        "key_id": key_id,
    }


@router.post("/verify")
def verify_payment(
    payload: PaymentVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(PaymentOrder).filter(PaymentOrder.order_id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to verify this order")

    # Idempotent return if already verified for the same payment_id
    if order.status == "paid" and order.payment_id == payload.payment_id:
        sub = db.query(Subscription).filter(Subscription.user_id == current_user.id).first()
        return {
            "status": "success",
            "message": "Payment already verified.",
            "plan": sub.plan if sub else order.plan_tier,
        }

    key_id, key_secret = _get_razorpay_credentials()

    # 1. Verify Razorpay HMAC-SHA256 signature
    msg = f"{payload.order_id}|{payload.payment_id}".encode("utf-8")
    expected_sig = hmac.new(key_secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected_sig, payload.signature):
        raise HTTPException(status_code=400, detail="Invalid payment verification signature.")

    # 2. Independently verify payment status, amount, and currency with Razorpay
    try:
        resp = httpx.get(
            f"https://api.razorpay.com/v1/payments/{payload.payment_id}",
            auth=(key_id, key_secret),
            timeout=10.0,
        )
        resp.raise_for_status()
        payment_data = resp.json()
    except httpx.HTTPError as exc:
        logger.error("Razorpay payment fetch failed: %s", exc)
        raise HTTPException(status_code=502, detail="Could not verify payment with Razorpay.")

    if (
        payment_data.get("status") != "captured"
        or payment_data.get("order_id") != order.order_id
        or payment_data.get("amount") != order.amount
        or payment_data.get("currency") != order.currency
    ):
        raise HTTPException(
            status_code=400,
            detail="Payment is not captured or does not match order amount/currency.",
        )

    order.status = "paid"
    order.payment_id = payload.payment_id
    order.signature = payload.signature
    sub = _activate_subscription(db, current_user.id, order.plan_tier)
    db.commit()

    return {"status": "success", "message": "Payment verified! Subscription activated.", "plan": sub.plan}


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    webhook_secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "").strip()
    if not webhook_secret:
        raise HTTPException(status_code=503, detail="Webhook secret not configured.")
    if not x_razorpay_signature:
        raise HTTPException(status_code=400, detail="Missing X-Razorpay-Signature header.")

    body = await request.body()
    expected_sig = hmac.new(webhook_secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected_sig, x_razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")

    event = await request.json()
    if event.get("event") == "payment.captured":
        payment_entity = event.get("payload", {}).get("payment", {}).get("entity", {})
        order_id = payment_entity.get("order_id")
        payment_id = payment_entity.get("id")
        if order_id and payment_id:
            order = db.query(PaymentOrder).filter(PaymentOrder.order_id == order_id).first()
            if order and order.status != "paid":
                if (
                    payment_entity.get("amount") == order.amount
                    and payment_entity.get("currency") == order.currency
                ):
                    order.status = "paid"
                    order.payment_id = payment_id
                    _activate_subscription(db, order.user_id, order.plan_tier)
                    db.commit()

    return {"status": "ok"}
