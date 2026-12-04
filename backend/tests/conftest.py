"""Shared Pytest fixtures for VoxShift AI Phase 3 tests."""

from collections.abc import Generator
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.db.mongodb import get_database, mongo_manager
from app.main import create_application
from tests.fakes import InMemoryAsyncDatabase


@pytest.fixture
def anyio_backend() -> str:
    """Restrict anyio pytest plugin to asyncio."""
    return "asyncio"


@pytest.fixture
def temp_storage_dir(tmp_path: Path) -> Path:
    """Provide an isolated temporary storage directory per test."""
    storage_root = tmp_path / "storage"
    storage_root.mkdir(parents=True, exist_ok=True)
    return storage_root


@pytest.fixture
def fake_db() -> InMemoryAsyncDatabase:
    """Provide a clean in-memory async MongoDB double per test."""
    return InMemoryAsyncDatabase()


@pytest.fixture
def client(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    fake_db: InMemoryAsyncDatabase,
) -> Generator[TestClient, None, None]:
    """Create a FastAPI TestClient using isolated storage and mocked MongoDB dependency."""
    storage_root = tmp_path / "storage"
    monkeypatch.setenv("STORAGE_PATH", str(storage_root))
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.delenv("MONGODB_URI", raising=False)
    get_settings.cache_clear()

    async def _noop_connect(*_args, **_kwargs) -> bool:
        return False

    async def _noop_close() -> None:
        return None

    monkeypatch.setattr(mongo_manager, "connect", _noop_connect)
    monkeypatch.setattr(mongo_manager, "close", _noop_close)

    test_app = create_application()

    async def _override_get_database():
        return fake_db

    test_app.dependency_overrides[get_database] = _override_get_database

    with TestClient(test_app) as test_client:
        yield test_client

    test_app.dependency_overrides.clear()
    get_settings.cache_clear()
