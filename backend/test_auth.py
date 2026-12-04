import io
import os
import tempfile
from pathlib import Path

# Isolate test DB and storage before importing backend modules
_tmp_dir = Path(tempfile.mkdtemp(prefix="voxshift_test_"))
os.environ["VOXSHIFT_JWT_SECRET"] = "test-secret-key-for-automated-suite-32chars"

import config  # noqa: E402

config.DB_PATH = _tmp_dir / "test.db"
config.UPLOAD_DIR = _tmp_dir / "voices"

import database  # noqa: E402

database.DB_PATH = config.DB_PATH
database.UPLOAD_DIR = config.UPLOAD_DIR

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402


def run_tests():
    with TestClient(app) as client:
        # 1. Unauthenticated requests to protected routes must fail with 401
        assert client.get("/api/auth/me").status_code == 401
        assert client.get("/api/voices").status_code == 401

        # 2. Signup validation (weak password rejected)
        bad_pw = client.post(
            "/api/auth/signup",
            json={"full_name": "Nikhil", "email": "nikhil@example.com", "password": "short"},
        )
        assert bad_pw.status_code == 422

        # 3. Valid signup sets HttpOnly cookie and persists user
        res = client.post(
            "/api/auth/signup",
            json={"full_name": "Nikhil P", "email": "nikhil@example.com", "password": "Password123"},
        )
        assert res.status_code == 201
        assert res.json()["user"]["email"] == "nikhil@example.com"
        assert "voxshift_session" in client.cookies

        # 4. Duplicate email rejected with 409
        dup = client.post(
            "/api/auth/signup",
            json={"full_name": "Clone", "email": "nikhil@example.com", "password": "Password123"},
        )
        assert dup.status_code == 409

        # 5. Session persists on /api/auth/me
        me = client.get("/api/auth/me")
        assert me.status_code == 200
        assert me.json()["user"]["full_name"] == "Nikhil P"

        # 6. Upload protected voice profile
        fake_wav = b"RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x80>\x00\x00\x00}\x00\x00\x02\x00\x10\x00data\x00\x00\x00\x00"
        create_voice = client.post(
            "/api/voices",
            data={
                "name": "Nikhil Studio",
                "language": "English",
                "duration": "4",
                "format": "WAV",
                "noise_reduction_planned": "true",
                "consent_verified": "true",
            },
            files={"file": ("nikhil.wav", io.BytesIO(fake_wav), "audio/wav")},
        )
        assert create_voice.status_code == 201
        voice_id = create_voice.json()["voice"]["id"]

        # Stream audio back while authenticated
        audio_res = client.get(f"/api/voices/{voice_id}/audio")
        assert audio_res.status_code == 200
        assert audio_res.content == fake_wav

        # Rename voice
        rename_res = client.patch(f"/api/voices/{voice_id}", json={"name": "Nikhil Booth"})
        assert rename_res.status_code == 200
        assert rename_res.json()["voice"]["name"] == "Nikhil Booth"

        # 7. Logout clears session and blocks private routes
        assert client.post("/api/auth/logout").status_code == 200
        assert client.get("/api/auth/me").status_code == 401
        assert client.get(f"/api/voices/{voice_id}/audio").status_code == 401

        # 8. Invalid password login fails with 401
        bad_login = client.post(
            "/api/auth/login",
            json={"email": "nikhil@example.com", "password": "WrongPassword9"},
        )
        assert bad_login.status_code == 401

        # 9. Forgot + Reset Password flow
        forgot = client.post("/api/auth/forgot-password", json={"email": "nikhil@example.com"})
        assert forgot.status_code == 200
        token = forgot.json()["devResetToken"]
        reset = client.post(
            "/api/auth/reset-password",
            json={"token": token, "new_password": "NewPassword456"},
        )
        assert reset.status_code == 200

        # Login with new password succeeds
        good_login = client.post(
            "/api/auth/login",
            json={"email": "nikhil@example.com", "password": "NewPassword456"},
        )
        assert good_login.status_code == 200

        # 10. Second user cannot access/delete first user's voice profile
        with TestClient(app) as client_b:
            res_b = client_b.post(
                "/api/auth/signup",
                json={"full_name": "Other User", "email": "other@example.com", "password": "Password123"},
            )
            assert res_b.status_code == 201
            assert client_b.get(f"/api/voices/{voice_id}/audio").status_code == 404
            assert client_b.delete(f"/api/voices/{voice_id}").status_code == 404

        # Delete voice as owner
        assert client.delete(f"/api/voices/{voice_id}").status_code == 200

    print("ALL BACKEND AUTH & VOICE TESTS PASSED")


if __name__ == "__main__":
    run_tests()
