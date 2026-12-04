"""Pydantic v2 schemas for User domain."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserPublic(BaseModel):
    """Safe public representation of an authenticated MongoDB user profile."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    firebase_uid: str
    full_name: str
    email: EmailStr
    profile_image_url: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserMeResponse(BaseModel):
    """Response envelope for /api/auth/me endpoints."""

    user: UserPublic


class UserProfileUpdate(BaseModel):
    """Permitted mutable fields on PATCH /api/auth/me.

    Protected fields (firebase_uid, email, is_active, role, permissions) are forbidden.
    """

    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    profile_image_url: str | None = Field(default=None, max_length=512)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("profile_image_url")
    @classmethod
    def validate_profile_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("Profile image URL must start with http:// or https://.")
        return cleaned
