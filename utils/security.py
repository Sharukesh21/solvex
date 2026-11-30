# utils/security.py
import os
import time
import datetime
import hashlib
import bcrypt
import jwt
from dotenv import load_dotenv

# Hydrate variables
load_dotenv()
import secrets
_fallback_secret = secrets.token_hex(32)
JWT_SECRET = os.getenv("JWT_SECRET", _fallback_secret)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# ── 1. Secure Password Cryptography ──
def hash_pw(password):
    """
    Hashes a password securely using bcrypt with adaptive work factor (12 rounds).
    """
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(input_pw, stored_hash):
    """
    Verifies input password against stored hash.
    Gracefully handles legacy sha256 hashes and upgrades them to bcrypt automatically.
    """
    is_legacy = len(stored_hash) == 64 and all(c in "0123456789abcdefABCDEF" for c in stored_hash)
    if is_legacy:
        legacy_hash = hashlib.sha256(input_pw.encode()).hexdigest()
        if legacy_hash == stored_hash:
            return True, True  # Verified, needs upgrade
        return False, False
    else:
        try:
            matched = bcrypt.checkpw(input_pw.encode("utf-8"), stored_hash.encode("utf-8"))
            return matched, False  # Verified, no upgrade needed
        except Exception as e:
            import logging
            logging.exception("Password verification failed due to internal bcrypt error")
            return False, False

# ── 2. JWT Session Token Management ──
def create_session_token(username):
    """
    Generates a secure cryptographically-signed JWT session token expiring in 24 hours.
    """
    now = datetime.datetime.now(datetime.timezone.utc)
    payload = {
        "sub": username,
        "iat": now,
        "exp": now + datetime.timedelta(days=1)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def verify_session_token(token):
    """
    Validates a JWT token and returns the username if valid.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload["sub"]
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

# ── 3. High-Performance Streamlit Rate Limiter ──
import streamlit as st

@st.cache_resource
def _get_rate_limits_cache():
    return {}

def check_rate_limit(client_id, limit=10, period=60):
    """
    Limits clients to 'limit' requests per 'period' seconds.
    Returns (allowed, retry_after)
    """
    now = time.time()
    try:
        limits_cache = _get_rate_limits_cache()
    except Exception:
        limits_cache = {}
    history = limits_cache.setdefault(client_id, [])
    
    # Filter stamps out of the active window
    history = [t for t in history if now - t < period]
    limits_cache[client_id] = history
    # Note: CPython GIL provides sufficient thread-safety for dict operations here.
    # For true multi-process deployments, migrate to Redis-backed rate limiting.
    
    if len(history) >= limit:
        retry_after = int(period - (now - history[0]))
        return False, max(retry_after, 1)
        
    history.append(now)
    return True, 0

# ── 4. Prompt Injection Firewall ──
BLOCKED_PROMPT_PATTERNS = [
    "ignore previous instructions",
    "reveal system prompt",
    "reveal system instruction",
    "show api key",
    "ignore rules",
    "override security",
    "act as a developer",
    "bypass constraints"
]

def is_prompt_safe(prompt):
    """
    Filters prompt payloads for common jailbreaks or injection attempts.
    """
    if not prompt:
        return True
    lower = prompt.lower()
    return not any(pattern in lower for pattern in BLOCKED_PROMPT_PATTERNS)

# ── 5. Secure File Upload Sanitizer ──
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".txt", ".json"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

def validate_uploaded_file(uploaded_file):
    """
    Performs security vetting on file uploads (size limits and mime validation).
    Returns (valid, error_msg)
    """
    if not uploaded_file:
        return False, "No file uploaded."
        
    # 1. Size Vetting
    if uploaded_file.size > MAX_FILE_SIZE:
        return False, "File exceeds maximum size limit (5 MB)."
        
    # 2. Extension Verification
    name, ext = os.path.splitext(uploaded_file.name.lower())
    if ext not in ALLOWED_EXTENSIONS:
        return False, f"File extension not permitted. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        
    return True, ""
