"""Firebase Admin SDK initialization and ID token verification utilities."""

import logging
from pathlib import Path
from typing import Any

from fastapi import HTTPException, status
import firebase_admin
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials
from firebase_admin.exceptions import FirebaseError

from app.core.config import BACKEND_DIR, Settings, get_settings

logger = logging.getLogger("voxshift.security")


def _build_firebase_credential(settings: Settings) -> credentials.Base | None:
    """Build Firebase Admin credentials from env vars or a service account file."""
    if settings.FIREBASE_ADMIN_CREDENTIALS:
        cred_path = Path(settings.FIREBASE_ADMIN_CREDENTIALS)
        if not cred_path.is_absolute():
            cred_path = BACKEND_DIR / cred_path
        if cred_path.is_file():
            return credentials.Certificate(str(cred_path))
        logger.warning("FIREBASE_ADMIN_CREDENTIALS file was not found.")

    if (
        settings.FIREBASE_PROJECT_ID
        and settings.FIREBASE_CLIENT_EMAIL
        and settings.FIREBASE_PRIVATE_KEY
    ):
        service_account_info = {
            "type": "service_account",
            "project_id": settings.FIREBASE_PROJECT_ID,
            "client_email": settings.FIREBASE_CLIENT_EMAIL,
            "private_key": settings.FIREBASE_PRIVATE_KEY,
            "token_uri": "https://oauth2.googleapis.com/token",
        }
        return credentials.Certificate(service_account_info)

    return None


def get_firebase_app(settings: Settings | None = None) -> firebase_admin.App:
    """Return the initialized Firebase Admin app singleton."""
    active_settings = settings or get_settings()
    try:
        return firebase_admin.get_app()
    except ValueError:
        cred = _build_firebase_credential(active_settings)
        if cred is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Firebase authentication is not configured on the server.",
            )
        options = (
            {"projectId": active_settings.FIREBASE_PROJECT_ID}
            if active_settings.FIREBASE_PROJECT_ID
            else None
        )
        return firebase_admin.initialize_app(cred, options=options)


def verify_firebase_id_token(
    id_token: str,
    check_revoked: bool = False,
) -> dict[str, Any]:
    """Verify a Firebase ID token using the Firebase Admin SDK.

    Never trusts unsigned tokens or client-supplied UIDs.
    """
    if not id_token or not id_token.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    app = get_firebase_app()
    try:
        decoded = firebase_auth.verify_id_token(
            id_token.strip(),
            app=app,
            check_revoked=check_revoked,
        )
    except firebase_auth.ExpiredIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except firebase_auth.RevokedIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication session has been revoked. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except (
        firebase_auth.InvalidIdTokenError,
        firebase_auth.CertificateFetchError,
        ValueError,
        FirebaseError,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not decoded or not decoded.get("uid"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return decoded
