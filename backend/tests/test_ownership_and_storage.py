"""Tests for user data isolation, voice/conversion ownership, and local storage."""

from pathlib import Path

from bson import ObjectId
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_auth
import pytest

from app.core import security as security_module
from app.db.mongodb import CONVERSION_SESSIONS_COLLECTION, VOICE_PROFILES_COLLECTION
from app.models.common import utc_now
from app.services.storage import LocalStorageService, StorageCategory
from tests.fakes import InMemoryAsyncDatabase


def _mock_two_users(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(security_module, "get_firebase_app", lambda *_a, **_kw: object())

    tokens = {
        "token-alice": {"uid": "uid-alice", "email": "alice@resona.ai", "name": "Alice"},
        "token-bob": {"uid": "uid-bob", "email": "bob@resona.ai", "name": "Bob"},
    }

    def _verify(token: str, app=None, check_revoked: bool = False):
        _ = (app, check_revoked)
        if token not in tokens:
            raise firebase_auth.InvalidIdTokenError("invalid")
        return tokens[token]

    monkeypatch.setattr(security_module.firebase_auth, "verify_id_token", _verify)


@pytest.mark.anyio
async def test_voice_profile_and_conversion_session_ownership_isolation(
    client: TestClient,
    fake_db: InMemoryAsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _mock_two_users(monkeypatch)

    # Unauthenticated requests must be rejected
    assert client.get("/api/voices").status_code == 401
    assert client.get("/api/converter/sessions").status_code == 401

    alice_headers = {"Authorization": "Bearer token-alice"}
    bob_headers = {"Authorization": "Bearer token-bob"}

    alice_id = client.get("/api/auth/me", headers=alice_headers).json()["user"]["id"]
    bob_id = client.get("/api/auth/me", headers=bob_headers).json()["user"]["id"]

    now = utc_now()
    alice_voice_oid = ObjectId()
    bob_voice_oid = ObjectId()
    await fake_db[VOICE_PROFILES_COLLECTION].insert_one(
        {
            "_id": alice_voice_oid,
            "user_id": ObjectId(alice_id),
            "name": "Alice Studio",
            "language": "en",
            "status": "ready",
            "created_at": now,
            "updated_at": now,
        }
    )
    await fake_db[VOICE_PROFILES_COLLECTION].insert_one(
        {
            "_id": bob_voice_oid,
            "user_id": ObjectId(bob_id),
            "name": "Bob Studio",
            "language": "en",
            "status": "ready",
            "created_at": now,
            "updated_at": now,
        }
    )

    alice_session_oid = ObjectId()
    await fake_db[CONVERSION_SESSIONS_COLLECTION].insert_one(
        {
            "_id": alice_session_oid,
            "user_id": ObjectId(alice_id),
            "voice_profile_id": alice_voice_oid,
            "source_language": "en",
            "target_language": "hi",
            "processing_status": "completed",
            "created_at": now,
        }
    )

    # Alice sees only her voice profile and conversion session
    alice_voices = client.get("/api/voices", headers=alice_headers).json()["voices"]
    assert [v["id"] for v in alice_voices] == [str(alice_voice_oid)]
    assert client.get(f"/api/voices/{alice_voice_oid}", headers=alice_headers).status_code == 200

    alice_sessions = client.get("/api/converter/sessions", headers=alice_headers).json()["sessions"]
    assert [s["id"] for s in alice_sessions] == [str(alice_session_oid)]
    assert (
        client.get(f"/api/converter/sessions/{alice_session_oid}", headers=alice_headers).status_code
        == 200
    )

    # Bob cannot access Alice's voice profile or conversion session by ID
    assert client.get(f"/api/voices/{alice_voice_oid}", headers=bob_headers).status_code == 404
    assert (
        client.get(f"/api/converter/sessions/{alice_session_oid}", headers=bob_headers).status_code
        == 404
    )
    bob_voices = client.get("/api/voices", headers=bob_headers).json()["voices"]
    assert [v["id"] for v in bob_voices] == [str(bob_voice_oid)]
    assert client.get("/api/converter/sessions", headers=bob_headers).json()["sessions"] == []


def test_local_storage_service_crud_and_traversal_guard(temp_storage_dir: Path) -> None:
    storage = LocalStorageService(root_path=temp_storage_dir)
    storage.ensure_directories()

    for category in StorageCategory:
        assert (temp_storage_dir / category.value).is_dir()

    key = storage.save_bytes(
        category=StorageCategory.ORIGINAL_AUDIO,
        owner_id="user-1",
        filename="sample.wav",
        data=b"RIFFdemo",
    )
    assert storage.exists(key) is True
    assert storage.read_bytes(key) == b"RIFFdemo"
    assert storage.delete(key) is True
    assert storage.exists(key) is False

    with pytest.raises(ValueError):
        storage.resolve_key("../../outside.txt")
