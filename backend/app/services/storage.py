"""Storage service abstraction for audio files and voice profile artifacts.

Audio binaries are stored outside MongoDB Atlas in categorized directories so local
filesystem storage can be swapped for S3-compatible object storage in later phases.
"""

from abc import ABC, abstractmethod
from enum import StrEnum
from pathlib import Path
import re
import uuid

from app.core.config import Settings, get_settings


class StorageCategory(StrEnum):
    """Logical storage buckets corresponding to audio lifecycle stages."""

    ORIGINAL_AUDIO = "original_audio"
    PROCESSED_AUDIO = "processed_audio"
    VOICE_PROFILES = "voice_profiles"
    CONVERTED_AUDIO = "converted_audio"


_SAFE_SEGMENT_RE = re.compile(r"[^a-zA-Z0-9._-]+")


def _sanitize_segment(value: str, fallback: str = "item") -> str:
    cleaned = _SAFE_SEGMENT_RE.sub("_", value.strip()).strip("._")
    return cleaned or fallback


class StorageBackend(ABC):
    """Abstract storage interface enabling local or S3-compatible implementations."""

    @abstractmethod
    def ensure_directories(self) -> None:
        """Create required storage containers or buckets if needed."""

    @abstractmethod
    def save_bytes(
        self,
        category: StorageCategory,
        owner_id: str,
        filename: str,
        data: bytes,
    ) -> str:
        """Persist bytes and return an opaque relative storage key."""

    @abstractmethod
    def read_bytes(self, storage_key: str) -> bytes:
        """Read bytes for a stored object key."""

    @abstractmethod
    def delete(self, storage_key: str) -> bool:
        """Delete a stored object key, returning True if it existed."""

    @abstractmethod
    def exists(self, storage_key: str) -> bool:
        """Check whether a stored object key exists."""


class LocalStorageService(StorageBackend):
    """Filesystem-backed storage implementation using configurable STORAGE_PATH."""

    def __init__(self, root_path: Path) -> None:
        self.root_path = root_path.resolve()

    def ensure_directories(self) -> None:
        """Ensure the root directory and all four audio category folders exist."""
        self.root_path.mkdir(parents=True, exist_ok=True)
        for category in StorageCategory:
            (self.root_path / category.value).mkdir(parents=True, exist_ok=True)

    def resolve_key(self, storage_key: str) -> Path:
        """Resolve a storage key safely within root_path, blocking path traversal."""
        candidate = (self.root_path / storage_key).resolve()
        if self.root_path != candidate and self.root_path not in candidate.parents:
            raise ValueError("Invalid storage key outside configured storage root.")
        return candidate

    def save_bytes(
        self,
        category: StorageCategory,
        owner_id: str,
        filename: str,
        data: bytes,
    ) -> str:
        """Store audio bytes under <category>/<owner_id>/<uuid>_<filename>."""
        if not data:
            raise ValueError("Cannot store empty audio payload.")

        self.ensure_directories()
        safe_owner = _sanitize_segment(owner_id, fallback="anonymous")
        safe_name = _sanitize_segment(Path(filename).name, fallback="audio.bin")
        unique_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"

        relative_key = Path(category.value) / safe_owner / unique_name
        destination = self.resolve_key(relative_key.as_posix())
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
        return relative_key.as_posix()

    def read_bytes(self, storage_key: str) -> bytes:
        target = self.resolve_key(storage_key)
        if not target.is_file():
            raise FileNotFoundError(f"Storage object not found: {storage_key}")
        return target.read_bytes()

    def delete(self, storage_key: str) -> bool:
        target = self.resolve_key(storage_key)
        if not target.is_file():
            return False
        target.unlink()
        return True

    def exists(self, storage_key: str) -> bool:
        target = self.resolve_key(storage_key)
        return target.is_file()


def get_storage_service(settings: Settings | None = None) -> StorageBackend:
    """Factory returning the configured storage backend."""
    active_settings = settings or get_settings()
    return LocalStorageService(root_path=active_settings.STORAGE_PATH)
