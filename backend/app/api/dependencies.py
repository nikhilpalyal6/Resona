"""FastAPI dependency injection helpers for auth and database access."""

from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pymongo.asynchronous.database import AsyncDatabase

from app.db.mongodb import get_database
from app.schemas.user import UserPublic
from app.services import auth_service

bearer_scheme = HTTPBearer(auto_error=False)


def get_bearer_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    """Extract Bearer token from the Authorization header."""
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return credentials.credentials.strip()


async def get_current_user(
    token: str = Depends(get_bearer_token),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> UserPublic:
    """Resolve and validate the authenticated user from a Firebase ID token."""
    return await auth_service.authenticate_firebase_token(db, token)
