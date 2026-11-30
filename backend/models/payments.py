import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from backend.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    plan = Column(String, default="FREE", nullable=False)  # "FREE", "PRO_MONTHLY", "PRO_ANNUAL", "INSTITUTION"
    status = Column(String, default="ACTIVE", nullable=False)  # "ACTIVE", "EXPIRED", "CANCELLED"
    current_period_end = Column(DateTime, nullable=True)
    razorpay_subscription_id = Column(String, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class PaymentOrder(Base):
    __tablename__ = "payment_orders"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    order_id = Column(String, unique=True, nullable=False, index=True)  # Razorpay order_id
    amount = Column(Integer, nullable=False)  # in paise (e.g. 29900 = ₹299)
    currency = Column(String, default="INR", nullable=False)
    plan_tier = Column(String, nullable=False)
    status = Column(String, default="created", nullable=False)  # "created", "paid", "failed"
    payment_id = Column(String, nullable=True)
    signature = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
