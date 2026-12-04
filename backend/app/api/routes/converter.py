"""Protected Live Converter routes (ownership enforced; AI inference deferred)."""

from typing import Any

from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.api.dependencies import get_current_user
from app.db.mongodb import get_database
from app.schemas.conversion import ConversionSessionCreate, ConversionSessionRead
from app.schemas.user import UserPublic
from app.services import auth_service
from app.utils.responses import not_implemented_response

router = APIRouter(prefix="/converter", tags=["Converter"])


def _serialize_session(doc: dict[str, Any]) -> ConversionSessionRead:
    return ConversionSessionRead(
        id=str(doc["_id"]),
        user_id=str(doc["user_id"]),
        voice_profile_id=str(doc["voice_profile_id"]),
        source_language=doc.get("source_language", "en"),
        target_language=doc.get("target_language", "en"),
        duration=doc.get("duration"),
        audio_storage_path=doc.get("audio_storage_path"),
        processing_status=doc.get("processing_status", "pending"),
        created_at=doc["created_at"],
    )


@router.get("/sessions", summary="List authenticated user's conversion sessions")
async def list_conversion_sessions(
    current_user: UserPublic = Depends(get_current_user),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> dict[str, list[ConversionSessionRead]]:
    """Return conversion sessions owned strictly by the authenticated user."""
    docs = await auth_service.list_owned_conversion_sessions(db, current_user.id)
    return {"sessions": [_serialize_session(doc) for doc in docs]}


@router.get("/sessions/{session_id}", summary="Get an owned conversion session")
async def get_conversion_session(
    session_id: str,
    current_user: UserPublic = Depends(get_current_user),
    db: AsyncDatabase[dict[str, Any]] = Depends(get_database),
) -> dict[str, ConversionSessionRead]:
    """Return a conversion session only if owned by the authenticated user."""
    doc = await auth_service.get_owned_conversion_session(db, session_id, current_user.id)
    return {"session": _serialize_session(doc)}


@router.post("/sessions", summary="Start voice conversion session (Phase 4)")
async def create_conversion_session(
    payload: ConversionSessionCreate,
    current_user: UserPublic = Depends(get_current_user),
):
    """AI voice conversion inference is deferred to Phase 4."""
    _ = (payload, current_user)
    raise not_implemented_response("AI voice conversion", "Phase 4")
