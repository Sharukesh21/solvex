"""Central EV 2.0 AI Orchestrator: Guardrails, Intent Routing, and Prompt Composition."""
import os
import re
from typing import Tuple

_INJECTION_PATTERNS = (
    "ignore previous instructions",
    "reveal system prompt",
    "disregard all prior",
)


def apply_input_guardrails(raw_message: str) -> Tuple[bool, str]:
    """Return (is_safe, sanitized_message)."""
    msg = raw_message or ""
    if any(p in msg.lower() for p in _INJECTION_PATTERNS):
        return False, ""
    sanitized = re.sub(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "[EMAIL]", msg)
    return True, sanitized


def classify_intent(message: str, mode: str = "learn", has_image: bool = False) -> str:
    msg_lower = (message or "").lower()
    if has_image:
        return "image_solve"
    if mode and any(k in mode.lower() for k in ("neet", "jee")):
        return "neet_jee_mcq"
    if any(k in msg_lower for k in ("derive", "derivation", "prove", "show that")):
        return "derivation"
    if any(k in msg_lower for k in ("calculate", "find", "solve", "value", "=", "m/s", "ohm", "volt")):
        return "numerical"
    return "definition"


def select_model(intent: str, default_model: str) -> str:
    if intent in ("derivation", "numerical", "neet_jee_mcq", "image_solve"):
        return os.getenv("GEMINI_REASONING_MODEL", default_model)
    return default_model
