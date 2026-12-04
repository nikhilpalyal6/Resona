import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "voxshift.db"
UPLOAD_DIR = BASE_DIR / "storage" / "voices"
SECRET_FILE = BASE_DIR / ".jwt_secret"

COOKIE_NAME = "voxshift_session"
ACCESS_TOKEN_EXPIRE_DAYS = 7
JWT_ALGORITHM = "HS256"
MAX_UPLOAD_BYTES = 50 * 1024 * 1024
ALLOWED_AUDIO_EXTS = {"wav", "mp3", "flac", "webm", "ogg"}


def get_jwt_secret() -> str:
    env_secret = os.getenv("VOXSHIFT_JWT_SECRET")
    if env_secret:
        return env_secret
    if SECRET_FILE.exists():
        return SECRET_FILE.read_text(encoding="utf-8").strip()
    secret = secrets.token_urlsafe(48)
    SECRET_FILE.write_text(secret, encoding="utf-8")
    return secret


JWT_SECRET = get_jwt_secret()
