"""Firebase-authenticated user profile endpoints."""

from typing import Any

from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.api.dependencies import get_current_user
from app.db.mongodb import get_database
from app.schemas.user import UserMeResponse, UserProfileUpdate, UserPublic
from app.services import user_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.get("/me", response_model=UserMeResponse, summary="Get authenticated user profile")
async def get_me(current_user: UserPublic = Depends(get_current_user)) -> UserMeResponse:
    """Verify Firebase ID token and return the user's MongoDB application profile."""
    return UserMeResponse(user=current_user)


@router.patch("/me", response_model=UserMeResponse, summary="Update authenticated user profile")
async def update_me(
    payload: UserProfileUpdate,
    current_user: UserPublic = Depends(get_current_user),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> UserMeResponse:
    """Allow updating permitted profile fields (full_name, profile_image_url) only."""
    updated_doc = await user_service.update_user_profile(db, current_user.id, payload)
    return UserMeResponse(user=user_service.serialize_user(updated_doc))
