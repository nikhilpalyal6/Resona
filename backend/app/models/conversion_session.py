"""MongoDB document model for conversion_sessions."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.common import PyObjectId, utc_now


class ConversionSessionDocument(BaseModel):
    """Represents a document in the MongoDB `conversion_sessions` collection."""

    model_config = ConfigDict(populate_by_name=True)

    id: PyObjectId | None = Field(default=None, alias="_id")
    user_id: PyObjectId
    voice_profile_id: PyObjectId
    source_language: str = Field(default="en", max_length=32)
    target_language: str = Field(default="en", max_length=32)
    duration: float | None = Field(default=None, ge=0)
    audio_storage_path: str | None = Field(default=None, max_length=512)
    processing_status: Literal["pending", "processing", "completed", "failed"] = "pending"
    created_at: datetime = Field(default_factory=utc_now)
