"""Tests for Firebase token verification, MongoDB user profile sync, and /api/auth/me."""

from fastapi import HTTPException, status
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_auth
import pytest

from app.core import security as security_module
from app.db.mongodb import USERS_COLLECTION
from tests.fakes import InMemoryAsyncDatabase


def _install_fake_firebase_verifier(
    monkeypatch: pytest.MonkeyPatch,
    token_map: dict[str, dict | Exception],
) -> None:
    """Mock Firebase Admin app lookup & token verification cleanly."""
    monkeypatch.setattr(security_module, "get_firebase_app", lambda *_a, **_kw: object())

    def _fake_verify(id_token: str, app=None, check_revoked: bool = False):
        _ = (app, check_revoked)
        entry = token_map.get(id_token)
        if entry is None:
            raise firebase_auth.InvalidIdTokenError("Invalid token")
        if isinstance(entry, Exception):
            raise entry
        return entry

    monkeypatch.setattr(security_module.firebase_auth, "verify_id_token", _fake_verify)


def test_missing_authorization_returns_401(client: TestClient) -> None:
    res = client.get("/api/auth/me")
    assert res.status_code == 401


def test_invalid_and_expired_tokens_rejected_with_401(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _install_fake_firebase_verifier(
        monkeypatch,
        {
            "expired-token": firebase_auth.ExpiredIdTokenError("expired", cause=None),
            "invalid-token": firebase_auth.InvalidIdTokenError("invalid"),
        },
    )

    expired_res = client.get("/api/auth/me", headers={"Authorization": "Bearer expired-token"})
    assert expired_res.status_code == 401
    assert "expired" in expired_res.json()["detail"].lower()

    invalid_res = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid-token"})
    assert invalid_res.status_code == 401


def test_signup_profile_creation_and_persistence(
    client: TestClient,
    fake_db: InMemoryAsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _install_fake_firebase_verifier(
        monkeypatch,
        {
            "valid-signup-token": {
                "uid": "fb-uid-001",
                "email": "Nikhil@Studio.ai",
                "name": "Nikhil Palyal",
            }
        },
    )

    res = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer valid-signup-token"},
    )
    assert res.status_code == 200
    payload = res.json()["user"]
    assert payload["firebase_uid"] == "fb-uid-001"
    assert payload["email"] == "nikhil@studio.ai"
    assert payload["full_name"] == "Nikhil Palyal"
    assert payload["is_active"] is True
    assert "password" not in payload
    assert "hashed_password" not in payload

    # Verify MongoDB persistence (no password stored)
    assert len(fake_db[USERS_COLLECTION].docs) == 1
    stored_doc = fake_db[USERS_COLLECTION].docs[0]
    assert stored_doc["firebase_uid"] == "fb-uid-001"
    assert "password" not in stored_doc
    assert "hashed_password" not in stored_doc

    # Calling /api/auth/me again retrieves the existing user rather than duplicating
    second_res = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer valid-signup-token"},
    )
    assert second_res.status_code == 200
    assert second_res.json()["user"]["id"] == payload["id"]
    assert len(fake_db[USERS_COLLECTION].docs) == 1


def test_profile_update_and_protected_field_rejection(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _install_fake_firebase_verifier(
        monkeypatch,
        {
            "user-token": {
                "uid": "fb-uid-002",
                "email": "creator@resona.ai",
                "name": "Initial Name",
            }
        },
    )

    headers = {"Authorization": "Bearer user-token"}
    client.get("/api/auth/me", headers=headers)

    # Permitted update
    patch_res = client.patch(
        "/api/auth/me",
        headers=headers,
        json={
            "full_name": "Updated Creator",
            "profile_image_url": "https://cdn.resona.ai/avatar.png",
        },
    )
    assert patch_res.status_code == 200
    user = patch_res.json()["user"]
    assert user["full_name"] == "Updated Creator"
    assert user["profile_image_url"] == "https://cdn.resona.ai/avatar.png"

    # Attempt to modify protected fields (firebase_uid, is_active, role) must fail with 422
    forbidden_res = client.patch(
        "/api/auth/me",
        headers=headers,
        json={"firebase_uid": "spoofed-uid", "is_active": False, "role": "admin"},
    )
    assert forbidden_res.status_code == 422


@pytest.mark.anyio
async def test_inactive_account_blocked_with_403(
    client: TestClient,
    fake_db: InMemoryAsyncDatabase,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _install_fake_firebase_verifier(
        monkeypatch,
        {
            "inactive-token": {
                "uid": "fb-uid-inactive",
                "email": "disabled@resona.ai",
                "name": "Disabled User",
            }
        },
    )
    headers = {"Authorization": "Bearer inactive-token"}
    assert client.get("/api/auth/me", headers=headers).status_code == 200

    # Mark user inactive in MongoDB
    fake_db[USERS_COLLECTION].docs[0]["is_active"] = False

    blocked = client.get("/api/auth/me", headers=headers)
    assert blocked.status_code == 403


def test_missing_firebase_credentials_returns_503(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.services import auth_service as auth_service_module

    def _raise_unconfigured(*_a, **_kw):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase authentication is not configured on the server.",
        )

    monkeypatch.setattr(auth_service_module, "verify_firebase_id_token", _raise_unconfigured)
    res = client.get("/api/auth/me", headers={"Authorization": "Bearer some-token"})
    assert res.status_code == 503


def test_google_signin_claims_create_profile_with_avatar(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _install_fake_firebase_verifier(
        monkeypatch,
        {
            "google-id-token": {
                "uid": "fb-google-123",
                "email": "google.user@gmail.com",
                "name": "Google User",
                "picture": "https://lh3.googleusercontent.com/a/default-avatar",
                "firebase": {"sign_in_provider": "google.com"},
            }
        },
    )

    res = client.get("/api/auth/me", headers={"Authorization": "Bearer google-id-token"})
    assert res.status_code == 200
    user = res.json()["user"]
    assert user["firebase_uid"] == "fb-google-123"
    assert user["email"] == "google.user@gmail.com"
    assert user["full_name"] == "Google User"
    assert user["profile_image_url"] == "https://lh3.googleusercontent.com/a/default-avatar"
