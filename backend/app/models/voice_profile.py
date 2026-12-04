"""MongoDB document model for voice_profiles."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.common import PyObjectId, utc_now


class VoiceProfileDocument(BaseModel):
    """Represents a document in the MongoDB `voice_profiles` collection."""

    model_config = ConfigDict(populate_by_name=True)

    id: PyObjectId | None = Field(default=None, alias="_id")
    user_id: PyObjectId
    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=1000)
    storage_path: str | None = Field(default=None, max_length=512)
    sample_duration: float | None = Field(default=None, ge=0)
    language: str = Field(default="en", max_length=32)
    status: Literal["pending", "processing", "ready", "failed"] = "pending"
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)
