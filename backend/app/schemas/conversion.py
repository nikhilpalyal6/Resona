"""Pydantic v2 schemas for ConversionSession domain."""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ConversionStatus(StrEnum):
    """Allowed lifecycle states for a voice conversion session."""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class ConversionSessionCreate(BaseModel):
    """Payload for requesting a voice conversion session."""

    voice_profile_id: str = Field(..., min_length=24, max_length=24)
    source_language: str = Field(default="en", min_length=2, max_length=32)
    target_language: str = Field(default="en", min_length=2, max_length=32)

    @field_validator("source_language", "target_language")
    @classmethod
    def clean_language(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if len(cleaned) < 2:
            raise ValueError("Language code must be at least 2 characters.")
        return cleaned


class ConversionSessionRead(BaseModel):
    """Public representation of a conversion session."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    voice_profile_id: str
    source_language: str
    target_language: str
    duration: float | None = None
    audio_storage_path: str | None = None
    processing_status: ConversionStatus
    created_at: datetime
