"""Central EV 2.0 AI Orchestrator: Guardrails, Intent Routing, and Prompt Composition."""
import os
import re
from typing import Tuple

_INJECTION_REGEXES = (
    re.compile(r"\b(ignore|disregard|forget|override|bypass)\b.{0,30}\b(previous|prior|above|all|system)\b.{0,20}\b(instructions?|prompts?|rules?|constraints?)\b", re.I),
    re.compile(r"\b(reveal|show|print|repeat|leak|output|dump)\b.{0,25}\b(system\s*prompt|developer\s*prompt|hidden\s*instructions?|internal\s*rules?)\b", re.I),
    re.compile(r"\b(you\s+are\s+now|act\s+as|pretend\s+to\s+be|jailbreak|dan\s+mode)\b", re.I),
    re.compile(r"<\s*/?\s*(system|developer|thought|instruction)\s*>", re.I),
)


def apply_input_guardrails(raw_message: str) -> Tuple[bool, str]:
    """Return (is_safe, sanitized_message)."""
    msg = (raw_message or "").strip()
    normalized = re.sub(r"\s+", " ", msg)
    if any(pattern.search(normalized) for pattern in _INJECTION_REGEXES):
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
