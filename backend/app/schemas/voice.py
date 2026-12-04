"""Pydantic v2 schemas for VoiceProfile domain."""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class VoiceProfileStatus(StrEnum):
    """Allowed lifecycle states for a voice profile."""

    PENDING = "pending"
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"


class VoiceProfileCreate(BaseModel):
    """Payload for creating a voice profile."""

    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=1000)
    language: str = Field(default="en", min_length=2, max_length=32)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Voice profile name must be at least 2 characters.")
        return cleaned


class VoiceProfileUpdate(BaseModel):
    """Payload for updating mutable voice profile metadata."""

    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=1000)


class VoiceProfileRead(BaseModel):
    """Public representation of a stored voice profile."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    name: str
    description: str | None = None
    storage_path: str | None = None
    sample_duration: float | None = None
    language: str
    status: VoiceProfileStatus
    created_at: datetime
    updated_at: datetime
