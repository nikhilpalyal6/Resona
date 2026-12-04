"""Application configuration loaded from environment variables via Pydantic Settings."""

from functools import lru_cache
import json
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Typed runtime settings for the Resona backend."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE_PATH),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "Resona API"
    APP_VERSION: str = "0.3.0"
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    API_PREFIX: str = "/api"
    API_V1_PREFIX: str = "/api/v1"

    # MongoDB Atlas configuration (read from backend/.env)
    MONGODB_URI: str | None = Field(
        default=None,
        description="MongoDB Atlas connection string.",
    )
    MONGODB_DATABASE: str = Field(
        default="voxshift_ai",
        description="Target MongoDB database name.",
    )

    # Firebase Admin SDK service-account configuration (backend-only)
    FIREBASE_PROJECT_ID: str | None = Field(default=None)
    FIREBASE_CLIENT_EMAIL: str | None = Field(default=None)
    FIREBASE_PRIVATE_KEY: str | None = Field(default=None)
    FIREBASE_ADMIN_CREDENTIALS: str | None = Field(default=None)

    CORS_ORIGINS: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    STORAGE_PATH: Path = Field(default=BACKEND_DIR / "storage")
    MAX_UPLOAD_BYTES: int = 50 * 1024 * 1024
    ALLOWED_AUDIO_EXTENSIONS: tuple[str, ...] = ("wav", "mp3", "flac", "webm", "ogg")

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        """Allow CORS_ORIGINS as a comma-separated string or JSON list."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON must be a list of origins.")
                return [str(origin).strip() for origin in parsed if str(origin).strip()]
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        if isinstance(value, (list, tuple)):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        raise ValueError("Invalid CORS_ORIGINS format.")

    @field_validator("STORAGE_PATH", mode="before")
    @classmethod
    def resolve_storage_path(cls, value: object) -> Path:
        """Resolve relative storage paths against the backend root directory."""
        path = Path(str(value)) if value is not None else BACKEND_DIR / "storage"
        if not path.is_absolute():
            path = BACKEND_DIR / path
        return path.resolve()

    @field_validator("MONGODB_URI")
    @classmethod
    def validate_mongodb_uri(cls, value: str | None) -> str | None:
        """Validate MongoDB URI scheme when configured."""
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("mongodb://") or cleaned.startswith("mongodb+srv://")):
            raise ValueError("MONGODB_URI must start with 'mongodb://' or 'mongodb+srv://'.")
        return cleaned

    @field_validator("FIREBASE_PRIVATE_KEY")
    @classmethod
    def normalize_private_key(cls, value: str | None) -> str | None:
        """Normalize escaped newlines in PEM private keys loaded from .env."""
        if value is None:
            return None
        cleaned = value.strip().strip('"').strip("'")
        if not cleaned:
            return None
        return cleaned.replace("\\n", "\n")

    @property
    def resolved_database_name(self) -> str:
        """Use explicit database path in MONGODB_URI if set, otherwise MONGODB_DATABASE."""
        if self.MONGODB_URI:
            parsed = urlparse(self.MONGODB_URI)
            db_from_uri = parsed.path.lstrip("/").split("/")[0].strip()
            if db_from_uri:
                return db_from_uri
        return self.MONGODB_DATABASE


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
