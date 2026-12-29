import os
from datetime import datetime, timedelta, timezone
from typing import Optional, Union, Any
from jose import jwt
import bcrypt
from dotenv import load_dotenv

# Ensure .env is loaded
load_dotenv()

# Secret key for JWT — loaded strictly from environment in production
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    if ENVIRONMENT in ("production", "prod", "staging"):
        raise RuntimeError(
            "CRITICAL SECURITY ERROR: SECRET_KEY environment variable must be set in production! "
            "Refusing to boot with fallback credentials."
        )
    # Dev-only fallback with warning
    SECRET_KEY = "dev-only-insecure-secret-key-change-in-production-2025"

ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))

def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Ensure both are bytes
    plain_password_bytes = plain_password.encode('utf-8')
    hashed_password_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(plain_password_bytes, hashed_password_bytes)

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(pwd_bytes, salt)
    return hashed_password.decode('utf-8')

def create_access_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt





# ─── Token Revocation (Redis + In-Memory Fallback) ───────────────────────────
_REVOKED_TOKENS_MEM: set[str] = set()


def _token_key(token: str) -> str:
    import hashlib
    return f"revoked_jwt:{hashlib.sha256(token.encode('utf-8')).hexdigest()}"


def revoke_token(token: str, ttl_seconds: int = 86400) -> None:
    if not token:
        return
    key = _token_key(token)
    _REVOKED_TOKENS_MEM.add(key)
    try:
        import redis as _redis
        redis_url = os.getenv("REDIS_URL", "")
        if redis_url:
            client = _redis.Redis.from_url(redis_url, socket_connect_timeout=1)
            client.setex(key, ttl_seconds, "1")
    except Exception:
        pass


def is_token_revoked(token: str) -> bool:
    if not token:
        return False
    key = _token_key(token)
    if key in _REVOKED_TOKENS_MEM:
        return True
    try:
        import redis as _redis
        redis_url = os.getenv("REDIS_URL", "")
        if redis_url:
            client = _redis.Redis.from_url(redis_url, socket_connect_timeout=1)
            return bool(client.exists(key))
    except Exception:
        pass
    return False
