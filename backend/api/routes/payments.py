import os
import uuid
import hmac
import hashlib
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.database import get_db
from backend.api.deps import get_current_user
from backend.models.user import User
from backend.models.payments import Subscription, PaymentOrder

router = APIRouter(prefix="/payments", tags=["Subscription & Razorpay"])

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "rzp_test_placeholder")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "mock_secret")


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
            "id": "FREE_OPEN_ACCESS",
            "name": "Community & Academic Tier",
            "price": 0,
            "period": "Forever Free",
            "features": [
                "100% Unrestricted Access to All Educational Engines",
                "Unlimited AI Socratic Physics Mentorship",
                "Full DGE Blueprint Question Paper Generator & PDF Engine",
                "Handwritten Answer Script AI Vision Grader",
                "1v1 Live Quiz Battle Arena with Dynamic ELO",
                "Virtual 2D Physics Laboratory Experiments",
                "Complete Tamil & English Bilingual Video Library"
            ]
        }
    ]


@router.get("/subscription")
def get_user_subscription(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns an unconditional lifetime active subscription for all users."""
    return {
        "status": "ACTIVE",
        "plan": "CENTUM_OPEN_ACADEMIC",
        "is_active": True,
        "is_pro": True,
        "current_period_end": None,
        "message": "Full unrestricted educational access granted."
    }


@router.post("/create-order")
def create_payment_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    amounts = {
        "PRO_MONTHLY": 29900,  # ₹299
        "PRO_ANNUAL": 249900   # ₹2499
    }
    if payload.plan_tier not in amounts:
        raise HTTPException(status_code=400, detail="Invalid plan_tier")
    amount = amounts[payload.plan_tier]
    fake_order_id = f"order_{uuid.uuid4().hex[:14]}"

    order = PaymentOrder(
        user_id=current_user.id,
        order_id=fake_order_id,
        amount=amount,
        currency="INR",
        plan_tier=payload.plan_tier,
        status="created"
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    return {
        "order_id": order.order_id,
        "amount": order.amount,
        "currency": order.currency,
        "key_id": RAZORPAY_KEY_ID
    }


@router.post("/verify")
def verify_payment(
    payload: PaymentVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(PaymentOrder).filter(PaymentOrder.order_id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to verify this order")

    # In production, verify genuine Razorpay HMAC SHA256 signature
    env = os.getenv("ENVIRONMENT", "development").lower()
    if env in ("production", "prod"):
        msg = f"{payload.order_id}|{payload.payment_id}".encode("utf-8")
        secret = RAZORPAY_KEY_SECRET.encode("utf-8")
        expected_sig = hmac.new(secret, msg, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected_sig, payload.signature):
            raise HTTPException(status_code=400, detail="Invalid payment verification signature.")

    order.status = "paid"
    order.payment_id = payload.payment_id
    order.signature = payload.signature

    sub = db.query(Subscription).filter(Subscription.user_id == current_user.id).first()
    if not sub:
        sub = Subscription(user_id=current_user.id)
        db.add(sub)

    days = 365 if order.plan_tier == "PRO_ANNUAL" else 30
    sub.plan = order.plan_tier
    sub.status = "ACTIVE"
    sub.current_period_end = datetime.utcnow() + timedelta(days=days)

    db.commit()
    return {"status": "success", "message": "Payment verified! Subscription activated.", "plan": sub.plan}
