from fastapi import Request, HTTPException
from jose import jwt, JWTError
from backend.auth.security import SECRET_KEY, ALGORITHM


def verify_token(request: Request) -> dict:
    """
    Verify the app's own JWT token from the Authorization header.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authentication token")

    token = auth_header.split(" ")[1]

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user(request: Request) -> dict:
    """
    Dependency to retrieve the currently authenticated user payload from the JWT token.
    """
    return verify_token(request)
