"""Protected Voice Library & Voice Studio routes (ownership enforced; upload/AI deferred)."""

from typing import Any

from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.api.dependencies import get_current_user
from app.db.mongodb import get_database
from app.schemas.user import UserPublic
from app.schemas.voice import VoiceProfileCreate, VoiceProfileRead
from app.services import auth_service
from app.utils.responses import not_implemented_response

router = APIRouter(prefix="/voices", tags=["Voices"])


def _serialize_voice_profile(doc: dict[str, Any]) -> VoiceProfileRead:
    return VoiceProfileRead(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        name=doc["name"],
        description=doc.get("description"),
        storage_path=doc.get("storage_path"),
        sample_duration=doc.get("sample_duration"),
        language=doc.get("language", "en"),
        status=doc.get("status", "pending"),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"],
    )


@router.get("", summary="List authenticated user's voice profiles")
async def list_voice_profiles(
    current_user: UserPublic = Depends(get_current_user),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> dict[str, list[VoiceProfileRead]]:
    """Return voice profiles owned strictly by the authenticated user."""
    docs = await auth_service.list_owned_voice_profiles(db, current_user.id)
    return {"voices": [_serialize_voice_profile(doc) for doc in docs]}


@router.get("/{voice_id}", summary="Get an owned voice profile")
async def get_voice_profile(
    voice_id: str,
    current_user: UserPublic = Depends(get_current_user),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> dict[str, VoiceProfileRead]:
    """Return a voice profile only if owned by the authenticated user."""
    doc = await auth_service.get_owned_voice_profile(db, voice_id, current_user.id)
    return {"voice": _serialize_voice_profile(doc)}


@router.post("", summary="Create voice profile (Phase 4)")
async def create_voice_profile(
    payload: VoiceProfileCreate,
    current_user: UserPublic = Depends(get_current_user),
):
    """Audio upload and voice cloning are deferred to Phase 4."""
    _ = (payload, current_user)
    raise not_implemented_response("Voice profile upload and cloning", "Phase 4")
