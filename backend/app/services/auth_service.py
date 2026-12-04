"""Authentication and resource-ownership access control services."""

from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import verify_firebase_id_token
from app.db.mongodb import CONVERSION_SESSIONS_COLLECTION, VOICE_PROFILES_COLLECTION
from app.schemas.user import UserPublic
from app.services import user_service


async def authenticate_firebase_token(
    db: AsyncDatabase[dict[str, Any]],
    id_token: str,
) -> UserPublic:
    """Verify Firebase ID token and return active MongoDB user profile."""
    claims = verify_firebase_id_token(id_token)
    user_doc = await user_service.get_or_create_user_from_claims(db, claims)

    if not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    return user_service.serialize_user(user_doc)


def _parse_object_id(raw_id: str, label: str = "Resource") -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{label} not found.",
        )
    return ObjectId(raw_id)


async def list_owned_voice_profiles(
    db: AsyncDatabase[dict[str, Any]],
    user_id: str,
) -> list[dict[str, Any]]:
    """Return voice profiles belonging strictly to the authenticated user."""
    owner_oid = _parse_object_id(user_id, "User")
    cursor = (
        db[VOICE_PROFILES_COLLECTION]
        .find({"user_id": owner_oid})
        .sort("created_at", DESCENDING)
    )
    return [doc async for doc in cursor]


async def get_owned_voice_profile(
    db: AsyncDatabase[dict[str, Any]],
    profile_id: str,
    user_id: str,
) -> dict[str, Any]:
    """Fetch a voice profile only if it belongs to the authenticated user."""
    profile_oid = _parse_object_id(profile_id, "Voice profile")
    owner_oid = _parse_object_id(user_id, "User")
    doc = await db[VOICE_PROFILES_COLLECTION].find_one(
        {"_id": profile_oid, "user_id": owner_oid}
    )
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Voice profile not found.",
        )
    return doc


async def list_owned_conversion_sessions(
    db: AsyncDatabase[dict[str, Any]],
    user_id: str,
) -> list[dict[str, Any]]:
    """Return conversion sessions belonging strictly to the authenticated user."""
    owner_oid = _parse_object_id(user_id, "User")
    cursor = (
        db[CONVERSION_SESSIONS_COLLECTION]
        .find({"user_id": owner_oid})
        .sort("created_at", DESCENDING)
    )
    return [doc async for doc in cursor]


async def get_owned_conversion_session(
    db: AsyncDatabase[dict[str, Any]],
    session_id: str,
    user_id: str,
) -> dict[str, Any]:
    """Fetch a conversion session only if it belongs to the authenticated user."""
    session_oid = _parse_object_id(session_id, "Conversion session")
    owner_oid = _parse_object_id(user_id, "User")
    doc = await db[CONVERSION_SESSIONS_COLLECTION].find_one(
        {"_id": session_oid, "user_id": owner_oid}
    )
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversion session not found.",
        )
    return doc
