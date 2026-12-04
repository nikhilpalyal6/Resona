"""User persistence and profile management in MongoDB."""

from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.db.mongodb import USERS_COLLECTION
from app.models.common import utc_now
from app.schemas.user import UserProfileUpdate, UserPublic


def serialize_user(document: dict[str, Any]) -> UserPublic:
    """Convert a MongoDB user document into a safe public schema."""
    return UserPublic(
        id=str(document["_id"]),
        firebase_uid=document["firebase_uid"],
        full_name=document["full_name"],
        email=document["email"],
        profile_image_url=document.get("profile_image_url"),
        is_active=bool(document.get("is_active", True)),
        created_at=document["created_at"],
        updated_at=document["updated_at"],
    )


async def get_user_by_firebase_uid(
    db: AsyncDatabase[dict[str, Any]],
    firebase_uid: str,
) -> dict[str, Any] | None:
    """Fetch a user document by trusted Firebase UID."""
    return await db[USERS_COLLECTION].find_one({"firebase_uid": firebase_uid})


async def get_or_create_user_from_claims(
    db: AsyncDatabase[dict[str, Any]],
    claims: dict[str, Any],
) -> dict[str, Any]:
    """Retrieve an existing user by Firebase UID or create their profile on first login/signup."""
    firebase_uid = str(claims["uid"])
    existing = await get_user_by_firebase_uid(db, firebase_uid)
    if existing is not None:
        picture = claims.get("picture")
        if (
            not existing.get("profile_image_url")
            and isinstance(picture, str)
            and picture.strip().startswith(("http://", "https://"))
        ):
            updated = await db[USERS_COLLECTION].find_one_and_update(
                {"_id": existing["_id"]},
                {"$set": {"profile_image_url": picture.strip(), "updated_at": utc_now()}},
                return_document=True,
            )
            if updated is not None:
                return updated
        return existing

    raw_email = (claims.get("email") or "").strip().lower()
    if not raw_email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated token is missing an email address.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    existing_email_owner = await db[USERS_COLLECTION].find_one({"email": raw_email})
    if existing_email_owner is not None and existing_email_owner.get("firebase_uid") != firebase_uid:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists under a different identity.",
        )

    display_name = (claims.get("name") or "").strip()
    if not display_name:
        display_name = raw_email.split("@", 1)[0][:100] or "Resona Member"

    picture = claims.get("picture")
    profile_image_url = (
        str(picture).strip()
        if isinstance(picture, str) and picture.strip().startswith(("http://", "https://"))
        else None
    )

    now = utc_now()
    user_doc: dict[str, Any] = {
        "firebase_uid": firebase_uid,
        "full_name": display_name[:100],
        "email": raw_email,
        "profile_image_url": profile_image_url,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = await db[USERS_COLLECTION].insert_one(user_doc)
        user_doc["_id"] = result.inserted_id
        return user_doc
    except DuplicateKeyError:
        fetched = await get_user_by_firebase_uid(db, firebase_uid)
        if fetched is not None:
            return fetched
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )


async def update_user_profile(
    db: AsyncDatabase[dict[str, Any]],
    user_id: str,
    payload: UserProfileUpdate,
) -> dict[str, Any]:
    """Update only allowed user profile fields (full_name, profile_image_url)."""
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    updates: dict[str, Any] = {}
    provided_fields = payload.model_fields_set

    if "full_name" in provided_fields and payload.full_name is not None:
        updates["full_name"] = payload.full_name
    if "profile_image_url" in provided_fields:
        updates["profile_image_url"] = payload.profile_image_url

    if not updates:
        existing = await db[USERS_COLLECTION].find_one({"_id": ObjectId(user_id)})
        if existing is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return existing

    updates["updated_at"] = utc_now()
    updated = await db[USERS_COLLECTION].find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$set": updates},
        return_document=True,
    )
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return updated
