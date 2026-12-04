"""Shared MongoDB document helpers (ObjectId serialization and UTC timestamps)."""

from datetime import datetime, timezone
from typing import Annotated, Any

from bson import ObjectId
from pydantic import BeforeValidator


def validate_object_id(value: Any) -> str:
    """Validate and serialize a MongoDB ObjectId or 24-char hex string to str."""
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, str) and ObjectId.is_valid(value):
        return str(ObjectId(value))
    raise ValueError("Invalid MongoDB ObjectId.")


PyObjectId = Annotated[str, BeforeValidator(validate_object_id)]


def utc_now() -> datetime:
    """Return a timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)
