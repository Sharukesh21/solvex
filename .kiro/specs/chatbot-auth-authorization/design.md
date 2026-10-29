# Design Document: chatbot-auth-authorization

## Overview

This document describes the authentication and authorization improvements for the PhysicsAI chatbot application. The existing system uses SHA-256 password hashing with no brute-force protection, hardcoded API keys, and a completely unauthenticated FastAPI backend with a shared global chat session. The goal is to harden the Streamlit frontend (`stdbot.py`) with bcrypt hashing, login rate limiting, session tokens with expiry, and secure API key management — while adding JWT-based authentication, per-user sessions, role-based access control, and restricted CORS to the FastAPI backend (`api.py`). The user data model (`users.json`) will be extended to support roles, account lockout state, and refresh tokens.

The design covers both the Streamlit app layer and the FastAPI layer as independent but complementary security surfaces, since they share the same `users.json` store and the same Gemini API key concern.


---

## Architecture

```mermaid
graph TD
    subgraph Client["Client Layer"]
        SB["Streamlit Browser\n(stdbot.py)"]
        WF["Web Frontend\n(Vite / React)"]
    end

    subgraph Auth["Auth Layer"]
        SBAuth["Streamlit Auth Module\n- bcrypt hashing\n- rate limiting\n- session tokens"]
        JWTM["JWT Middleware\n(api.py)\n- token validation\n- role extraction"]
    end

    subgraph App["Application Layer"]
        SBAPP["Streamlit App Logic\n- chat, bookmarks, history"]
        FAPI["FastAPI Server\n- /auth/login\n- /chat (protected)\n- /clear (admin only)"]
    end

    subgraph Data["Data Layer"]
        UDB["users.json\n- bcrypt hash\n- role\n- lockout fields\n- refresh tokens"]
        ENV[".env file\n- GEMINI_API_KEY\n- JWT_SECRET\n- ALLOWED_ORIGINS"]
    end

    SB -->|"form submit"| SBAuth
    SBAuth -->|"read/write"| UDB
    SBAuth -->|"session token to st.session_state"| SBAPP
    SBAPP -->|"reads key"| ENV

    WF -->|"POST /auth/login"| FAPI
    WF -->|"POST /chat with Bearer JWT"| FAPI
    FAPI --> JWTM
    JWTM -->|"validate"| UDB
    FAPI -->|"reads key"| ENV
```

---

## Sequence Diagrams

### Login Flow — Streamlit (stdbot.py)

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Streamlit UI
    participant AM as Auth Module
    participant DB as users.json

    U->>UI: Submit username + password
    UI->>AM: login_user(username, password)
    AM->>DB: load_users()
    DB-->>AM: user record
    AM->>AM: check lockout (failed_attempts, locked_until)
    alt Account locked
        AM-->>UI: Error("Account locked until time")
    else Not locked
        AM->>AM: bcrypt.checkpw(password, stored_hash)
        alt Password wrong
            AM->>DB: increment failed_attempts
            AM-->>UI: Error("Incorrect password")
        else Password correct
            AM->>AM: generate_session_token(username)
            AM->>DB: reset failed_attempts, store session_token + expires_at
            AM-->>UI: Success(session_token)
            UI->>UI: st.session_state.session_token = token
        end
    end
```

### Login Flow — FastAPI (api.py)

```mermaid
sequenceDiagram
    participant C as Web Client
    participant API as FastAPI /auth/login
    participant DB as users.json
    participant JWT as JWT Library

    C->>API: POST /auth/login {username, password}
    API->>DB: load_users()
    DB-->>API: user record
    API->>API: check lockout
    alt Locked
        API-->>C: 403 Account locked
    else Not locked
        API->>API: bcrypt.checkpw(password, hash)
        alt Wrong password
            API->>DB: increment failed_attempts
            API-->>C: 401 Unauthorized
        else Correct
            API->>JWT: create_access_token(sub=username, role=role)
            API->>JWT: create_refresh_token(sub=username)
            API->>DB: store refresh_token, reset failed_attempts
            API-->>C: 200 {access_token, refresh_token, token_type}
        end
    end
```

### Protected Endpoint Flow — FastAPI

```mermaid
sequenceDiagram
    participant C as Web Client
    participant MW as JWT Middleware
    participant EP as /chat Endpoint
    participant CS as ChatSessionStore

    C->>MW: POST /chat {message} + Authorization: Bearer token
    MW->>MW: jwt.decode(token, JWT_SECRET)
    alt Token invalid / expired
        MW-->>C: 401 Unauthorized
    else Valid
        MW->>EP: request + CurrentUser(username, role)
        EP->>CS: get_or_create_session(username)
        CS-->>EP: user_chat_session
        EP->>EP: session.send_message(message)
        EP-->>C: 200 {reply}
    end
```

---

## Components and Interfaces

### Component 1: AuthModule (stdbot.py)

**Purpose**: Handles all authentication logic for the Streamlit app — password hashing, login validation, brute-force protection, and session token lifecycle.

**Interface**:
```python
def register_user(username: str, password: str) -> tuple[bool, str]: ...
def login_user(username: str, password: str) -> tuple[bool, str, str | None]: ...
    # Returns (success, message, session_token_or_None)
def validate_session(username: str, token: str) -> bool: ...
def logout_user(username: str) -> None: ...
def generate_session_token() -> str: ...
```

**Responsibilities**:
- Hash passwords with bcrypt (work factor 12)
- Enforce lockout after `MAX_FAILED_ATTEMPTS` (default: 5) within a rolling window
- Generate and validate opaque session tokens stored in `users.json`
- Expire sessions after `SESSION_TTL_HOURS` (default: 24)
- Migrate existing SHA-256 hashes on first successful login

---

### Component 2: JWTMiddleware (api.py)

**Purpose**: FastAPI dependency that validates Bearer tokens on protected routes and injects the current user's identity and role into the request context.

**Interface**:
```python
class CurrentUser(BaseModel):
    username: str
    role: Literal["student", "admin"]

async def get_current_user(
    token: str = Depends(oauth2_scheme)
) -> CurrentUser: ...
```

**Responsibilities**:
- Decode and verify JWT signature using `JWT_SECRET` from environment
- Reject expired tokens with HTTP 401
- Extract `sub` (username) and `role` claims
- Provide `CurrentUser` to downstream route handlers

---

### Component 3: AuthRouter (api.py)

**Purpose**: FastAPI router exposing `/auth/login` and `/auth/refresh` endpoints.

**Interface**:
```python
@router.post("/auth/login") -> TokenResponse
@router.post("/auth/refresh") -> TokenResponse
```

**Responsibilities**:
- Validate credentials against `users.json` using bcrypt
- Issue short-lived access tokens (15 min) and long-lived refresh tokens (7 days)
- Enforce account lockout before credential check
- Reset failed attempt counter on successful login

---

### Component 4: ChatSessionStore (api.py)

**Purpose**: Replaces the global `global_chat_session` with a per-user session registry.

**Interface**:
```python
class ChatSessionStore:
    def get_or_create(self, username: str) -> genai.ChatSession: ...
    def clear(self, username: str) -> None: ...
    def clear_all(self) -> None: ...  # admin only
```

**Responsibilities**:
- Maintain an in-memory dict mapping `username` to `ChatSession`
- Lazily initialize sessions on first use
- Allow per-user and admin-wide session clearing

---

### Component 5: UserRepository (shared)

**Purpose**: Encapsulates all reads and writes to `users.json` with a consistent schema.

**Interface**:
```python
def load_users() -> dict[str, UserRecord]: ...
def save_users(users: dict[str, UserRecord]) -> None: ...
def get_user(username: str) -> UserRecord | None: ...
def update_user(username: str, updates: dict) -> None: ...
```

**Responsibilities**:
- Atomic file writes (write to temp file, then rename)
- Schema migration for legacy records missing new fields
- No business logic — pure data access

---

## Data Models

### UserRecord (users.json schema)

```python
class UserRecord(TypedDict):
    password: str                  # bcrypt hash ($2b$...) after migration
    role: Literal["student", "admin"]
    history: list[ChatHistory]
    bookmarks: list[Bookmark]
    failed_attempts: int           # consecutive failed logins
    locked_until: str | None       # ISO-8601 datetime or null
    session_token: str | None      # opaque token for Streamlit session
    session_expires_at: str | None # ISO-8601 datetime or null
    refresh_tokens: list[str]      # active refresh token JWTs (api.py)
```

**Validation Rules**:
- `password` must start with `$2b$` (bcrypt) after migration; legacy SHA-256 hashes are migrated on first login
- `role` defaults to `"student"` on registration
- `failed_attempts` is reset to 0 on successful login
- `locked_until` is set to `now + LOCKOUT_DURATION_MINUTES` when `failed_attempts >= MAX_FAILED_ATTEMPTS`
- `refresh_tokens` list is capped at 5 entries (oldest evicted); tokens are removed on logout

### TokenResponse (api.py)

```python
class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds until access_token expiry
```

### LoginRequest (api.py)

```python
class LoginRequest(BaseModel):
    username: str
    password: str
```

---

## Error Handling

### Error Scenario 1: Account Lockout

**Condition**: `failed_attempts >= MAX_FAILED_ATTEMPTS` and `locked_until` is in the future  
**Response**: Return error message "Account locked until \<time\>. Try again later." (Streamlit) or HTTP 403 with `{"detail": "Account locked until <ISO time>"}` (FastAPI)  
**Recovery**: Lockout expires automatically when `locked_until` passes; no manual unlock needed in MVP

### Error Scenario 2: Expired Session Token (Streamlit)

**Condition**: `st.session_state.session_token` exists but `session_expires_at` is in the past  
**Response**: Clear session state, redirect to login page with message "Your session has expired. Please log in again."  
**Recovery**: User logs in again to receive a fresh token

### Error Scenario 3: Expired / Invalid JWT (FastAPI)

**Condition**: Bearer token is missing, malformed, or expired  
**Response**: HTTP 401 `{"detail": "Could not validate credentials"}` with `WWW-Authenticate: Bearer` header  
**Recovery**: Client uses refresh token to obtain a new access token via `POST /auth/refresh`

### Error Scenario 4: Insufficient Role (FastAPI)

**Condition**: A `student` role user attempts to call an admin-only endpoint (e.g., `POST /clear` for all users)  
**Response**: HTTP 403 `{"detail": "Insufficient permissions"}`  
**Recovery**: No recovery — user must have admin role

### Error Scenario 5: Missing Environment Variable

**Condition**: `GEMINI_API_KEY` or `JWT_SECRET` not set in environment  
**Response**: Application fails at startup with a clear `ValueError: GEMINI_API_KEY not set in environment`  
**Recovery**: Operator sets the variable in `.env` and restarts

---

## Testing Strategy

### Unit Testing Approach

Test each auth function in isolation using `pytest`:
- `test_register_user`: valid registration, duplicate username rejection, weak password rejection
- `test_login_user`: correct credentials, wrong password, locked account, expired session
- `test_bcrypt_migration`: SHA-256 hash in DB triggers successful login and hash is replaced with bcrypt
- `test_lockout`: 5 consecutive failures trigger lockout; 6th attempt returns locked error
- `test_session_expiry`: session token past `expires_at` is rejected by `validate_session`
- `test_jwt_creation`: `create_access_token` produces decodable JWT with correct claims
- `test_jwt_validation`: expired token raises 401; tampered token raises 401
- `test_role_enforcement`: student token rejected on admin endpoint

### Property-Based Testing Approach

Use **Hypothesis** (Python) for invariant testing:

**Property Test Library**: `hypothesis`

- **Password hashing roundtrip**: For any non-empty password string, `bcrypt.checkpw(pw, hash_password(pw))` is always `True`
- **Lockout monotonicity**: After N failed attempts where N >= MAX_FAILED_ATTEMPTS, `is_locked(user)` is always `True` regardless of attempt order
- **Session token uniqueness**: For any two calls to `generate_session_token`, the returned tokens are always distinct
- **JWT claim preservation**: For any valid `(username, role)` pair, encoding then decoding a JWT always returns the same `(username, role)`

### Integration Testing Approach

Use `pytest` with `httpx.AsyncClient` against the FastAPI app:
- Full login then access protected endpoint then clear session flow
- Refresh token rotation: old refresh token invalidated after use
- CORS: requests from allowed origins succeed; requests from disallowed origins are rejected
- Per-user session isolation: two users' chat histories do not bleed into each other

---

## Performance Considerations

- **bcrypt work factor**: Factor 12 is recommended (~250ms on modern hardware). This is intentionally slow for security; it is acceptable for a login endpoint that is not called frequently. The Streamlit app calls it only at login time.
- **users.json file locking**: For a single-user or small-class deployment, file-based storage is acceptable. If concurrent writes become an issue (multiple Streamlit sessions), use `filelock` to serialize writes. A future migration to SQLite is recommended for production.
- **In-memory ChatSessionStore**: Sessions are held in RAM for the lifetime of the FastAPI process. A process restart clears all sessions. This is acceptable for the current scale; Redis can be added later for persistence.
- **JWT validation**: Stateless JWT validation is O(1) per request — no DB lookup needed for access tokens. Only refresh token validation requires a DB read.

---

## Security Considerations

- **API Key exposure**: Both `stdbot.py` and `api.py` currently hardcode Gemini API keys. These must be moved to a `.env` file loaded via `python-dotenv`. The `.env` file must be added to `.gitignore` immediately.
- **bcrypt vs SHA-256**: SHA-256 is a fast hash — an attacker with the `users.json` file can brute-force it in seconds. bcrypt with work factor 12 makes offline attacks computationally expensive.
- **JWT secret strength**: `JWT_SECRET` must be at least 32 random bytes. Generate with `python -c "import secrets; print(secrets.token_hex(32))"`.
- **CORS restriction**: `api.py` currently allows `"*"`. This must be restricted to the specific frontend origin. Credentials (`allow_credentials=True`) must not be combined with `allow_origins=["*"]`.
- **Refresh token storage**: Refresh tokens stored in `users.json` allow server-side revocation (logout invalidates the token). The list is capped to prevent unbounded growth.
- **Session token entropy**: Streamlit session tokens are generated with `secrets.token_urlsafe(32)` — 256 bits of entropy, not guessable.
- **Password policy**: Minimum 8 characters enforced at registration (upgraded from current 6). No maximum length to prevent hash-length attacks.
- **Timing attacks**: Use `bcrypt.checkpw` (constant-time) rather than string comparison for password verification. Use `hmac.compare_digest` for session token comparison.

---

## Dependencies

| Package | Purpose | Where Used |
|---|---|---|
| `bcrypt` | Password hashing | `stdbot.py`, `api.py` |
| `python-jose[cryptography]` | JWT creation and validation | `api.py` |
| `python-dotenv` | Load `.env` variables | `stdbot.py`, `api.py` |
| `filelock` | Serialize `users.json` writes | `stdbot.py`, `api.py` |
| `pytest` | Unit and integration tests | test suite |
| `hypothesis` | Property-based tests | test suite |
| `httpx` | Async HTTP client for FastAPI tests | test suite |

---

## Algorithmic Pseudocode

### Algorithm 1: login_user (stdbot.py)

```pascal
PROCEDURE login_user(username, password)
  INPUT: username: String, password: String
  OUTPUT: (success: Boolean, message: String, token: String | None)

  SEQUENCE
    users <- load_users()

    IF username NOT IN users THEN
      RETURN (False, "Username not found.", None)
    END IF

    user <- users[username]

    // Check lockout
    IF user.locked_until IS NOT NULL THEN
      locked_until <- parse_datetime(user.locked_until)
      IF now() < locked_until THEN
        RETURN (False, "Account locked until " + format(locked_until), None)
      ELSE
        // Lockout expired - reset
        user.failed_attempts <- 0
        user.locked_until <- None
      END IF
    END IF

    // Migrate SHA-256 hash if needed
    IF NOT user.password.startswith("$2b$") THEN
      IF sha256(password) EQUALS user.password THEN
        user.password <- bcrypt_hash(password)
        save_users(users)
      ELSE
        user.failed_attempts <- user.failed_attempts + 1
        IF user.failed_attempts >= MAX_FAILED_ATTEMPTS THEN
          user.locked_until <- now() + LOCKOUT_DURATION
        END IF
        save_users(users)
        RETURN (False, "Incorrect password.", None)
      END IF
    ELSE
      // Normal bcrypt check
      IF NOT bcrypt_verify(password, user.password) THEN
        user.failed_attempts <- user.failed_attempts + 1
        IF user.failed_attempts >= MAX_FAILED_ATTEMPTS THEN
          user.locked_until <- now() + LOCKOUT_DURATION
        END IF
        save_users(users)
        RETURN (False, "Incorrect password.", None)
      END IF
    END IF

    // Success path
    token <- generate_session_token()
    user.failed_attempts <- 0
    user.locked_until <- None
    user.session_token <- token
    user.session_expires_at <- now() + SESSION_TTL
    save_users(users)

    RETURN (True, "Welcome back!", token)
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- `username` and `password` are non-empty strings
- `users.json` is readable

**Postconditions:**
- If success: `user.failed_attempts == 0`, `user.session_token` is set, `user.session_expires_at` is in the future
- If failure: `user.failed_attempts` is incremented; if `>= MAX_FAILED_ATTEMPTS`, `user.locked_until` is set
- `users.json` is updated atomically

**Loop Invariants**: N/A (no loops)

---

### Algorithm 2: validate_session (stdbot.py)

```pascal
PROCEDURE validate_session(username, token)
  INPUT: username: String, token: String
  OUTPUT: is_valid: Boolean

  SEQUENCE
    users <- load_users()

    IF username NOT IN users THEN
      RETURN False
    END IF

    user <- users[username]

    IF user.session_token IS NULL THEN
      RETURN False
    END IF

    // Constant-time comparison to prevent timing attacks
    IF NOT hmac_compare(token, user.session_token) THEN
      RETURN False
    END IF

    IF user.session_expires_at IS NULL THEN
      RETURN False
    END IF

    IF now() > parse_datetime(user.session_expires_at) THEN
      // Expired - clean up
      user.session_token <- None
      user.session_expires_at <- None
      save_users(users)
      RETURN False
    END IF

    RETURN True
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- `username` and `token` are non-empty strings

**Postconditions:**
- Returns `True` only if token matches stored token AND is not expired
- Expired tokens are cleared from storage as a side effect

---

### Algorithm 3: get_current_user JWT dependency (api.py)

```pascal
PROCEDURE get_current_user(authorization_header)
  INPUT: authorization_header: String (e.g. "Bearer eyJ...")
  OUTPUT: CurrentUser OR raises HTTP 401

  SEQUENCE
    IF authorization_header IS NULL OR NOT starts_with("Bearer ") THEN
      RAISE HTTP_401("Missing or malformed Authorization header")
    END IF

    token <- authorization_header[7:]  // strip "Bearer "

    TRY
      payload <- jwt_decode(token, JWT_SECRET, algorithms=["HS256"])
    CATCH JWTExpiredError
      RAISE HTTP_401("Token has expired")
    CATCH JWTError
      RAISE HTTP_401("Could not validate credentials")
    END TRY

    username <- payload.get("sub")
    role <- payload.get("role")

    IF username IS NULL OR role IS NULL THEN
      RAISE HTTP_401("Invalid token claims")
    END IF

    RETURN CurrentUser(username=username, role=role)
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- `JWT_SECRET` is loaded from environment

**Postconditions:**
- Returns a `CurrentUser` with verified `username` and `role` claims
- Any invalid, expired, or tampered token raises HTTP 401

---

### Algorithm 4: create_access_token (api.py)

```pascal
PROCEDURE create_access_token(username, role)
  INPUT: username: String, role: String
  OUTPUT: token: String (JWT)

  SEQUENCE
    now_ts <- now()
    payload <- {
      "sub": username,
      "role": role,
      "iat": now_ts,
      "exp": now_ts + ACCESS_TOKEN_TTL,   // 15 minutes
      "type": "access"
    }
    token <- jwt_encode(payload, JWT_SECRET, algorithm="HS256")
    RETURN token
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- `JWT_SECRET` is a non-empty string loaded from environment
- `username` is a valid registered username
- `role` is one of `"student"`, `"admin"`

**Postconditions:**
- Returned token decodes to the same `username` and `role`
- Token expires exactly `ACCESS_TOKEN_TTL` seconds from creation

---

### Algorithm 5: ChatSessionStore.get_or_create (api.py)

```pascal
PROCEDURE get_or_create(username)
  INPUT: username: String
  OUTPUT: chat_session: GenAI ChatSession

  SEQUENCE
    IF username IN session_store THEN
      RETURN session_store[username]
    END IF

    // Initialize new session for this user
    model <- load_genai_model_with_system_prompt()
    session <- model.start_chat(history=[])
    session_store[username] <- session
    RETURN session
  END SEQUENCE
END PROCEDURE
```

**Preconditions:**
- `GEMINI_API_KEY` is configured
- `username` is a non-empty authenticated username

**Postconditions:**
- Returns the same session object on repeated calls for the same username
- Different usernames always receive different session objects (no cross-contamination)

**Loop Invariants**: N/A

---

## Key Functions with Formal Specifications

### hash_password(password: str) -> str

```python
def hash_password(password: str) -> str:
    """Hash a plaintext password using bcrypt with work factor 12."""
```

**Preconditions:**
- `password` is a non-empty string
- `len(password) <= 72` (bcrypt limit; enforce at registration)

**Postconditions:**
- Returns a string starting with `$2b$12$`
- `bcrypt.checkpw(password.encode(), result.encode())` is always `True`
- Two calls with the same password return different hashes (random salt)

---

### require_role(required_role: str) -> Callable

```python
def require_role(required_role: Literal["admin"]) -> Callable:
    """FastAPI dependency factory that enforces role-based access."""
```

**Preconditions:**
- `required_role` is a valid role string

**Postconditions:**
- Returns a dependency that raises HTTP 403 if `current_user.role != required_role`
- Does not raise if `current_user.role == required_role`

---

### register_user(username: str, password: str) -> tuple[bool, str]

```python
def register_user(username: str, password: str) -> tuple[bool, str]:
```

**Preconditions:**
- `username` is 3-30 characters, alphanumeric + underscores only
- `password` is at least 8 characters

**Postconditions:**
- If username already exists: returns `(False, "Username already exists.")`
- If success: user is stored with bcrypt hash, `role="student"`, `failed_attempts=0`, `locked_until=None`
- Newly registered user can immediately log in with the same credentials

---

## Example Usage

### Streamlit — Secure Login Flow

```python
# In stdbot.py login handler
if st.button("Login", key="btn_login", use_container_width=True):
    if lu.strip() and lp.strip():
        ok, msg, token = login_user(lu.strip(), lp.strip())
        if ok:
            st.session_state.logged_in = True
            st.session_state.username = lu.strip()
            st.session_state.session_token = token
            st.rerun()
        else:
            st.error(f"❌ {msg}")

# In main app — validate session on every rerun
if st.session_state.logged_in:
    if not validate_session(st.session_state.username, st.session_state.session_token):
        st.session_state.logged_in = False
        st.warning("Session expired. Please log in again.")
        st.rerun()
```

### FastAPI — Protected Chat Endpoint

```python
# In api.py
@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    req: ChatRequest,
    current_user: CurrentUser = Depends(get_current_user)
):
    session = chat_store.get_or_create(current_user.username)
    response = session.send_message(req.message)
    return ChatResponse(reply=response.text)

# Admin-only clear all sessions
@app.post("/clear")
async def clear_all_chats(
    current_user: CurrentUser = Depends(require_role("admin"))
):
    chat_store.clear_all()
    return {"status": "All sessions cleared"}

# User clears their own session
@app.post("/clear/me")
async def clear_my_chat(
    current_user: CurrentUser = Depends(get_current_user)
):
    chat_store.clear(current_user.username)
    return {"status": "Your session cleared"}
```

### Environment Variable Setup

```python
# config.py (shared by stdbot.py and api.py)
import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
JWT_SECRET = os.environ.get("JWT_SECRET")
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY not set in environment")
if not JWT_SECRET:
    raise ValueError("JWT_SECRET not set in environment")
```

```ini
# .env (never commit this file)
GEMINI_API_KEY=your_actual_key_here
JWT_SECRET=your_32_byte_random_hex_here
ALLOWED_ORIGINS=http://localhost:5173,https://your-production-domain.com
```

---

## Correctness Properties

- **For all passwords p: bcrypt_verify(p, hash_password(p)) = True** — hashing and verification are always consistent
- **For all users u: login succeeds implies u.failed_attempts = 0** — successful login always resets the counter
- **For all users u: u.failed_attempts >= MAX_FAILED_ATTEMPTS implies is_locked(u) = True** — lockout is always enforced when threshold is reached
- **For all session tokens t: validate_session(u, t) = True implies t was issued by generate_session_token for u and has not expired** — no token is valid unless legitimately issued
- **For all JWTs j: decode(encode(claims, secret), secret).claims = claims** — JWT encode/decode roundtrip is lossless
- **For all users u1 != u2: chat_store.get_or_create(u1) != chat_store.get_or_create(u2)** — chat sessions are never shared between users
- **For all requests r without valid Bearer token: protected_endpoint(r) raises HTTP 401** — no unauthenticated access to protected routes
- **For all student users u: admin_endpoint(u) raises HTTP 403** — role enforcement is always applied
