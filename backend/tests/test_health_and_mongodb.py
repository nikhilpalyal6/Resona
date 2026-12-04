"""Tests for application startup, CORS, Swagger docs, and MongoDB health checks."""

from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings, get_settings
from app.db.mongodb import MongoDBManager, mongo_manager


def test_app_root_and_swagger_docs(client: TestClient) -> None:
    root_res = client.get("/")
    assert root_res.status_code == 200
    body = root_res.json()
    assert body["service"] == "Resona API"
    assert body["docs"] == "/docs"
    assert "X-Request-ID" in root_res.headers

    docs_res = client.get("/docs")
    assert docs_res.status_code == 200

    openapi_res = client.get("/openapi.json")
    assert openapi_res.status_code == 200
    paths = openapi_res.json()["paths"]
    assert "/api/health" in paths
    assert "/api/health/database" in paths
    assert "/api/auth/me" in paths


def test_cors_allows_vite_frontend(client: TestClient) -> None:
    response = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_health_endpoint_and_v1_alias(client: TestClient) -> None:
    for path in ("/api/health", "/api/v1/health"):
        response = client.get(path)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["service"] == "Resona API"
        assert "timestamp" in data


def test_mongodb_health_unreachable_returns_safe_503(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def _unhealthy():
        return False, "Database is unreachable."

    monkeypatch.setattr(mongo_manager, "check_health", _unhealthy)

    response = client.get("/api/health/database")
    assert response.status_code == 503
    data = response.json()
    assert data["status"] == "error"
    assert data["database"] == "mongodb"
    assert data["state"] == "unreachable"
    assert "mongodb+srv" not in str(data)


def test_mongodb_health_reachable_returns_200(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def _healthy():
        return True, "Database connection is healthy."

    monkeypatch.setattr(mongo_manager, "check_health", _healthy)

    response = client.get("/api/health/database")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["database"] == "mongodb"
    assert data["state"] == "reachable"


@pytest.mark.anyio
async def test_mongodb_manager_handles_missing_and_unreachable_uri(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    manager = MongoDBManager()
    monkeypatch.delenv("MONGODB_URI", raising=False)
    get_settings.cache_clear()

    no_uri_settings = Settings(_env_file=None, MONGODB_URI=None, STORAGE_PATH=tmp_path)
    assert await manager.connect(no_uri_settings) is False
    ok, msg = await manager.check_health(no_uri_settings)
    assert ok is False
    assert "not configured" in msg.lower()

    bad_uri_settings = Settings(
        _env_file=None,
        MONGODB_URI="mongodb://127.0.0.1:59999/test_db?serverSelectionTimeoutMS=250",
        STORAGE_PATH=tmp_path,
    )
    assert await manager.connect(bad_uri_settings) is False
    ok_bad, msg_bad = await manager.check_health(bad_uri_settings)
    assert ok_bad is False
    assert "unreachable" in msg_bad.lower()

    await manager.close()
    get_settings.cache_clear()


def test_settings_normalizes_firebase_private_key_and_db_name(tmp_path: Path) -> None:
    s = Settings(
        MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/voxshift_custom?retryWrites=true",
        FIREBASE_PRIVATE_KEY='"-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n"',
        STORAGE_PATH=tmp_path,
    )
    assert s.resolved_database_name == "voxshift_custom"
    assert "\nABC\n" in s.FIREBASE_PRIVATE_KEY
