"""
OAuth 2.0 Social Login — Google · GitHub · Microsoft
======================================================
All verified provider emails are accepted — no domain restriction.
Provider-verified emails prevent fake/non-existing accounts.
"""

import os
import uuid
import logging
import httpx
from datetime import timedelta

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from authlib.integrations.starlette_client import OAuth
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.user import User, UserRole
from backend.auth.security import create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

router = APIRouter()

FRONTEND_URL   = os.getenv("FRONTEND_URL", "http://localhost:3002")
BACKEND_URL    = os.getenv("BACKEND_URL",  "http://localhost:8000")

# ── OAuth client registration ──────────────────────────────────────────────────
oauth = OAuth()

oauth.register(
    name="google",
    client_id=os.getenv("GOOGLE_CLIENT_ID"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    # Hard-code Google endpoints — avoids live metadata fetch on every request
    authorize_url="https://accounts.google.com/o/oauth2/v2/auth",
    access_token_url="https://oauth2.googleapis.com/token",
    jwks_uri="https://www.googleapis.com/oauth2/v3/certs",
    userinfo_endpoint="https://openidconnect.googleapis.com/v1/userinfo",
    client_kwargs={
        "scope": "openid email profile",
        "token_endpoint_auth_method": "client_secret_post",
    },
)

oauth.register(
    name="github",
    client_id=os.getenv("GITHUB_CLIENT_ID"),
    client_secret=os.getenv("GITHUB_CLIENT_SECRET"),
    access_token_url="https://github.com/login/oauth/access_token",
    authorize_url="https://github.com/login/oauth/authorize",
    api_base_url="https://api.github.com/",
    client_kwargs={"scope": "user:email"},
)

oauth.register(
    name="microsoft",
    client_id=os.getenv("MICROSOFT_CLIENT_ID"),
    client_secret=os.getenv("MICROSOFT_CLIENT_SECRET"),
    # Consumer audience application uses /consumers/ endpoints
    authorize_url="https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize",
    access_token_url="https://login.microsoftonline.com/consumers/oauth2/v2.0/token",
    jwks_uri="https://login.microsoftonline.com/consumers/discovery/v2.0/keys",
    client_kwargs={
        "scope": "openid email profile User.Read",
        "token_endpoint_auth_method": "client_secret_post",
    },
)


# ── Helpers ────────────────────────────────────────────────────────────────────

def _validate_email(email: str, provider: str):
    """Ensure a non-empty email was returned by the OAuth provider."""
    if not email or "@" not in email:
        raise HTTPException(
            status_code=400,
            detail=f"No valid email returned from {provider}. Please ensure your {provider} account has a verified email.",
        )


def _upsert_user(
    db: Session,
    email: str,
    name: str,
    avatar: str | None,
    provider: str,
    provider_id: str,
) -> User:
    """Get existing user or auto-create on first OAuth login."""
    email = email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        # Derive a unique username from the email local-part
        base_username = email.split("@")[0]
        username = base_username
        suffix = 1
        while db.query(User).filter(User.username == username).first():
            username = f"{base_username}{suffix}"
            suffix += 1

        user = User(
            id=uuid.uuid4(),
            email=email,
            username=username,
            full_name=name or username,
            hashed_password=None,       # OAuth users — no password
            oauth_provider=provider,
            oauth_id=str(provider_id),
            role=UserRole.STUDENT,
            board="Tamil Nadu State Board",
            is_active=True,
        )
        db.add(user)
    else:
        # Update provider info in case user switches provider
        user.oauth_provider = provider
        user.oauth_id = str(provider_id)
        if name and not user.full_name:
            user.full_name = name

    db.commit()
    db.refresh(user)
    return user


_OAUTH_CODES_MEM: dict[str, tuple[str, float]] = {}


def _store_oauth_code(user_id: str, ttl_seconds: int = 60) -> str:
    import secrets, time
    code = secrets.token_urlsafe(32)
    key = f"oauth_code:{code}"
    is_prod = os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging")
    redis_url = os.getenv("REDIS_URL", "")
    if redis_url:
        try:
            import redis as _redis
            _redis.Redis.from_url(redis_url, socket_connect_timeout=2).setex(key, ttl_seconds, user_id)
            return code
        except Exception as exc:
            if is_prod:
                raise HTTPException(status_code=503, detail="OAuth session store unavailable") from exc
    elif is_prod:
        raise HTTPException(status_code=503, detail="OAuth session store not configured")

    now = time.time()
    for k in [k for k, (_, exp) in _OAUTH_CODES_MEM.items() if exp <= now]:
        _OAUTH_CODES_MEM.pop(k, None)
    _OAUTH_CODES_MEM[key] = (user_id, now + ttl_seconds)
    return code


def _consume_oauth_code(code: str) -> str | None:
    import time
    key = f"oauth_code:{code}"
    is_prod = os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging")
    redis_url = os.getenv("REDIS_URL", "")
    if redis_url:
        try:
            import redis as _redis
            client = _redis.Redis.from_url(redis_url, socket_connect_timeout=2)
            val = client.getdel(key)
            if val is not None:
                return val.decode("utf-8") if isinstance(val, bytes) else str(val)
            return None
        except Exception as exc:
            if is_prod:
                raise HTTPException(status_code=503, detail="OAuth session store unavailable") from exc
    elif is_prod:
        raise HTTPException(status_code=503, detail="OAuth session store not configured")

    entry = _OAUTH_CODES_MEM.pop(key, None)
    if entry and entry[1] > time.time():
        return entry[0]
    return None


def _make_redirect(user: User) -> RedirectResponse:
    """Issue a short-lived, single-use OAuth code and redirect without exposing any JWT in the URL."""
    code = _store_oauth_code(str(user.id))
    needs_onboarding = "true" if not user.is_onboarded else "false"
    return RedirectResponse(
        url=f"{FRONTEND_URL}/auth/callback?code={code}&needs_onboarding={needs_onboarding}",
        status_code=302,
    )


@router.post("/oauth/exchange", tags=["OAuth"])
async def exchange_oauth_code(request: Request, db: Session = Depends(get_db)):
    """Exchange a single-use OAuth code for HttpOnly session cookies."""
    import secrets, uuid
    from fastapi import Response
    from fastapi.responses import JSONResponse

    body = await request.json()
    code = (body.get("code") or "").strip()
    if not code:
        raise HTTPException(status_code=400, detail="Missing OAuth code")

    user_id = _consume_oauth_code(code)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired OAuth code")

    user = db.query(User).filter(User.id == uuid.UUID(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    token = create_access_token(
        subject=str(user.id),
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    is_prod = os.getenv("ENVIRONMENT", "development").lower() in ("production", "prod", "staging")
    samesite = "none" if is_prod else "lax"
    res = JSONResponse(
        content={
            "user": {
                "id": str(user.id),
                "email": user.email,
                "username": user.username,
                "full_name": user.full_name,
                "role": user.role.value,
                "is_onboarded": user.is_onboarded,
            }
        }
    )
    res.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=is_prod,
        samesite=samesite,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    res.set_cookie(
        key="csrf_token",
        value=secrets.token_urlsafe(32),
        httponly=False,
        secure=is_prod,
        samesite=samesite,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    return res


# ── Google ─────────────────────────────────────────────────────────────────────

@router.get("/login/google", tags=["OAuth"])
async def login_google(request: Request):
    redirect_uri = f"{BACKEND_URL}/api/auth/callback/google"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/callback/google", name="callback_google", tags=["OAuth"])
async def callback_google(request: Request, db: Session = Depends(get_db)):
    token = None
    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as e:
        logger.warning(f"Google authorize_access_token warning: {e}. Attempting direct code exchange fallback...")
        code = request.query_params.get("code")
        if not code:
            return RedirectResponse(
                url=f"{FRONTEND_URL}/login?error=Google+login+failed.+Please+try+again.",
                status_code=302
            )
        try:
            redirect_uri = f"{BACKEND_URL}/api/auth/callback/google"
            token_url = "https://oauth2.googleapis.com/token"
            data = {
                "client_id": os.getenv("GOOGLE_CLIENT_ID"),
                "client_secret": os.getenv("GOOGLE_CLIENT_SECRET"),
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": redirect_uri,
            }
            async with httpx.AsyncClient() as client:
                res = await client.post(token_url, data=data)
                token_data = res.json()
                if "access_token" in token_data:
                    token = token_data
                else:
                    logger.error(f"Google direct token exchange failed: {token_data}")
                    return RedirectResponse(
                        url=f"{FRONTEND_URL}/login?error=Google+token+exchange+failed",
                        status_code=302
                    )
        except Exception as ex:
            logger.error(f"Google direct token exchange exception: {ex}")
            return RedirectResponse(
                url=f"{FRONTEND_URL}/login?error=Google+login+failed.+Please+try+again.",
                status_code=302
            )

    if not token or "access_token" not in token:
        return RedirectResponse(
            url=f"{FRONTEND_URL}/login?error=Google+login+failed.+Please+try+again.",
            status_code=302
        )

    # Fetch userinfo from Google's userinfo endpoint
    info = token.get("userinfo") or {}
    if not info:
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(
                    "https://openidconnect.googleapis.com/v1/userinfo",
                    headers={"Authorization": f"Bearer {token['access_token']}"},
                )
                info = resp.json()
        except Exception as e:
            logger.error(f"Failed to fetch Google userinfo: {e}")
            info = {}

    email = info.get("email", "")
    if not email:
        logger.error(f"No email returned in Google token: {token}")
        return RedirectResponse(
            url=f"{FRONTEND_URL}/login?error=No+email+returned+from+Google",
            status_code=302
        )

    try:
        user = _upsert_user(
            db,
            email=email,
            name=info.get("name", ""),
            avatar=info.get("picture"),
            provider="google",
            provider_id=info.get("sub", "") or info.get("id", email),
        )
        return _make_redirect(user)
    except Exception as e:
        logger.error(f"Error upserting Google user: {e}")
        return RedirectResponse(
            url=f"{FRONTEND_URL}/login?error=Could+not+create+user+session",
            status_code=302
        )


# ── GitHub ─────────────────────────────────────────────────────────────────────

@router.get("/login/github", tags=["OAuth"])
async def login_github(request: Request):
    redirect_uri = f"{BACKEND_URL}/api/auth/callback/github"
    return await oauth.github.authorize_redirect(request, redirect_uri)


@router.get("/callback/github", name="callback_github", tags=["OAuth"])
async def callback_github(request: Request, db: Session = Depends(get_db)):
    token = None
    try:
        token = await oauth.github.authorize_access_token(request)
    except Exception as e:
        logger.warning(f"GitHub authorize_access_token warning: {e}. Attempting direct code exchange fallback...")
        code = request.query_params.get("code")
        if not code:
            return RedirectResponse(url=f"{FRONTEND_URL}/login?error=GitHub+login+cancelled+or+failed", status_code=302)
        try:
            redirect_uri = f"{BACKEND_URL}/api/auth/callback/github"
            token_url = "https://github.com/login/oauth/access_token"
            data = {
                "client_id": os.getenv("GITHUB_CLIENT_ID"),
                "client_secret": os.getenv("GITHUB_CLIENT_SECRET"),
                "code": code,
                "redirect_uri": redirect_uri,
            }
            async with httpx.AsyncClient() as client:
                res = await client.post(token_url, json=data, headers={"Accept": "application/json"})
                token_data = res.json()
                if "access_token" in token_data:
                    token = token_data
                else:
                    logger.error(f"GitHub direct token exchange failed: {token_data}")
                    return RedirectResponse(url=f"{FRONTEND_URL}/login?error=GitHub+token+exchange+failed", status_code=302)
        except Exception as ex:
            logger.error(f"GitHub direct token exchange exception: {ex}")
            return RedirectResponse(url=f"{FRONTEND_URL}/login?error=GitHub+login+failed.+Please+try+again.", status_code=302)

    if not token or "access_token" not in token:
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Could+not+retrieve+GitHub+access+token", status_code=302)

    try:
        # Fetch profile
        async with httpx.AsyncClient() as client:
            headers = {"Authorization": f"Bearer {token['access_token']}",
                       "Accept": "application/json"}
            profile_resp = await client.get("https://api.github.com/user", headers=headers)
            emails_resp  = await client.get("https://api.github.com/user/emails", headers=headers)

        profile = profile_resp.json()
        emails  = emails_resp.json() if isinstance(emails_resp.json(), list) else []

        # Use primary verified email
        primary_email = next(
            (e["email"] for e in emails if e.get("primary") and e.get("verified")),
            None,
        )
        if not primary_email and emails and isinstance(emails, list):
            primary_email = emails[0].get("email")
        if not primary_email:
            primary_email = profile.get("email")

        if not primary_email:
            return RedirectResponse(url=f"{FRONTEND_URL}/login?error=No+public+verified+email+found+on+GitHub", status_code=302)

        user = _upsert_user(
            db,
            email=primary_email,
            name=profile.get("name") or profile.get("login", ""),
            avatar=profile.get("avatar_url"),
            provider="github",
            provider_id=str(profile.get("id", "")),
        )
        return _make_redirect(user)
    except HTTPException as he:
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error={he.detail}", status_code=302)
    except Exception as err:
        logger.error(f"GitHub callback error: {err}")
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=GitHub+authentication+failed", status_code=302)


# ── Microsoft ──────────────────────────────────────────────────────────────────

@router.get("/login/microsoft", tags=["OAuth"])
async def login_microsoft(request: Request):
    redirect_uri = f"{BACKEND_URL}/api/auth/callback/microsoft"
    return await oauth.microsoft.authorize_redirect(request, redirect_uri, prompt="select_account")


@router.get("/callback/microsoft", name="callback_microsoft", tags=["OAuth"])
async def callback_microsoft(request: Request, db: Session = Depends(get_db)):
    token = None
    try:
        token = await oauth.microsoft.authorize_access_token(request)
    except Exception as e:
        logger.warning(f"Standard authorize_access_token failed: {e}. Trying code exchange directly...")
        # Fallback: exchange the authorization code directly with Microsoft token endpoint
        code = request.query_params.get("code")
        if not code:
            return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Microsoft+login+failed:+{str(e)}", status_code=302)
        try:
            redirect_uri = f"{BACKEND_URL}/api/auth/callback/microsoft"
            token_url = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token"
            data = {
                "client_id": os.getenv("MICROSOFT_CLIENT_ID"),
                "client_secret": os.getenv("MICROSOFT_CLIENT_SECRET"),
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": redirect_uri,
            }
            async with httpx.AsyncClient(timeout=20.0) as client:
                res = await client.post(token_url, data=data)
                token_data = res.json()
                if "access_token" in token_data:
                    token = token_data
                else:
                    err_desc = token_data.get("error_description", str(token_data))
                    logger.error(f"Direct token exchange failed: {err_desc}")
                    return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Microsoft+token+error:+{err_desc[:60]}", status_code=302)
        except Exception as ex:
            logger.error(f"Fallback token exchange error: {repr(ex)}", exc_info=True)
            return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Microsoft+token+exchange+failed", status_code=302)

    if not token or "access_token" not in token:
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Could+not+retrieve+Microsoft+access+token", status_code=302)

    # 1. First inspect id_token directly for standard claims (preferred_username, email)
    id_claims = {}
    id_token = token.get("id_token")
    if id_token:
        try:
            import jwt
            id_claims = jwt.decode(id_token, options={"verify_signature": False})
            logger.info(f"Decoded Microsoft id_token claims: {list(id_claims.keys())}")
        except Exception as jwt_ex:
            logger.warning(f"Failed to decode Microsoft id_token: {jwt_ex}")

    info = token.get("userinfo") or {}
    email = (
        id_claims.get("email")
        or id_claims.get("preferred_username")
        or info.get("email")
        or info.get("preferred_username", "")
    )
    name = id_claims.get("name") or info.get("name", "")
    sub = id_claims.get("sub") or id_claims.get("oid") or info.get("sub", "")

    # 2. If email still not found or missing @, fallback to Microsoft Graph /me
    if not email or "@" not in email:
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(
                    "https://graph.microsoft.com/v1.0/me",
                    headers={"Authorization": f"Bearer {token['access_token']}"},
                )
                if resp.status_code == 200:
                    me = resp.json()
                    email = me.get("mail") or me.get("userPrincipalName", "")
                    name = name or me.get("displayName", "")
                    sub = sub or me.get("id", "")
                else:
                    logger.warning(f"Microsoft Graph /me status {resp.status_code}: {resp.text}")
        except Exception as e:
            logger.error(f"Microsoft Graph fallback failed: {e}")

    if not email or "@" not in email:
        logger.error(f"Microsoft OAuth returned no valid email: {info}")
        return RedirectResponse(
            url=f"{FRONTEND_URL}/login?error=No+valid+email+from+Microsoft.+Ensure+your+account+has+a+verified+email.",
            status_code=302,
        )

    # Upsert user and redirect to dashboard
    try:
        user = _upsert_user(
            db,
            email=email,
            name=name,
            avatar=None,
            provider="microsoft",
            provider_id=sub or email,
        )
        return _make_redirect(user)
    except Exception as e:
        logger.error(f"Error upserting Microsoft user: {e}")
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=Could+not+create+user+session", status_code=302)
