import secrets
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, HTTPException, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from config import (
    ACCESS_TOKEN_EXPIRE_DAYS,
    ALLOWED_AUDIO_EXTS,
    COOKIE_NAME,
    MAX_UPLOAD_BYTES,
    UPLOAD_DIR,
)
from database import get_db, init_db
from security import (
    create_session_token,
    get_current_user,
    hash_password,
    validate_email,
    validate_password,
    verify_password,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="VoxShift AI Backend", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SignUpRequest(BaseModel):
    full_name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class AccountUpdateRequest(BaseModel):
    full_name: str | None = None
    current_password: str | None = None
    new_password: str | None = None


class RenameVoiceRequest(BaseModel):
    name: str


def _set_session_cookie(response: Response, user_id: str) -> None:
    token = create_session_token(user_id)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=ACCESS_TOKEN_EXPIRE_DAYS * 86400,
        path="/",
    )


def _log_activity(db, user_id: str, title: str, detail: str, act_type: str = "profile") -> None:
    now_label = datetime.now().strftime("Today, %H:%M")
    db.execute(
        """
        INSERT INTO activity_logs (id, user_id, title, detail, type, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (f"act-{uuid.uuid4().hex[:10]}", user_id, title, detail, act_type, now_label),
    )


def _serialize_voice(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "language": row["language"],
        "duration": row["duration"],
        "format": row["format"],
        "sampleRate": row["sample_rate"],
        "createdAt": row["created_at"],
        "status": "Saved",
        "qualityNote": row["quality_note"],
        "previewUrl": f"/api/voices/{row['id']}/audio",
        "isDemo": False,
        "consentVerified": bool(row["consent_verified"]),
        "noiseReductionPlanned": bool(row["noise_reduction_planned"]),
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.post("/api/auth/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignUpRequest, response: Response):
    full_name = (payload.full_name or "").strip()
    if len(full_name) < 2 or len(full_name) > 80:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Full name must be between 2 and 80 characters.",
        )

    email = validate_email(payload.email)
    password = validate_password(payload.password)

    user_id = f"usr-{uuid.uuid4().hex[:12]}"
    created_at = datetime.now(timezone.utc).date().isoformat()
    password_hash = hash_password(password)

    with get_db() as db:
        existing = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        db.execute(
            """
            INSERT INTO users (id, full_name, email, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, full_name, email, password_hash, created_at),
        )
        _log_activity(db, user_id, "Account created", f"Registered as {email}", "system")

    _set_session_cookie(response, user_id)
    return {
        "user": {
            "id": user_id,
            "full_name": full_name,
            "email": email,
            "created_at": created_at,
        }
    }


@app.post("/api/auth/login")
def login(payload: LoginRequest, response: Response):
    email = validate_email(payload.email)
    if not payload.password:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password is required.",
        )

    with get_db() as db:
        row = db.execute(
            "SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    _set_session_cookie(response, row["id"])
    return {
        "user": {
            "id": row["id"],
            "full_name": row["full_name"],
            "email": row["email"],
            "created_at": row["created_at"],
        }
    }


@app.post("/api/auth/logout")
def logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME, path="/", samesite="lax")
    return {"ok": True}


@app.get("/api/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}


@app.post("/api/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    email = validate_email(payload.email)
    token = None
    with get_db() as db:
        user = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if user:
            token = secrets.token_urlsafe(18)
            expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
            db.execute(
                """
                INSERT INTO password_resets (token, user_id, expires_at, used)
                VALUES (?, ?, ?, 0)
                """,
                (token, user["id"], expires_at),
            )

    result = {
        "message": "If an account exists for that email, a 15-minute reset code has been generated.",
    }
    if token:
        # Exposed for local workspace verification because no external SMTP server is configured
        result["devResetToken"] = token
    return result


@app.post("/api/auth/reset-password")
def reset_password(payload: ResetPasswordRequest):
    token = (payload.token or "").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Reset code is required.",
        )
    new_password = validate_password(payload.new_password)

    with get_db() as db:
        row = db.execute(
            "SELECT token, user_id, expires_at, used FROM password_resets WHERE token = ?",
            (token,),
        ).fetchone()
        if not row or row["used"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or already used reset code.",
            )
        if datetime.fromisoformat(row["expires_at"]) < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Reset code has expired. Please request a new one.",
            )

        db.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hash_password(new_password), row["user_id"]),
        )
        db.execute("UPDATE password_resets SET used = 1 WHERE token = ?", (token,))
        _log_activity(db, row["user_id"], "Password updated", "Password reset completed", "system")

    return {"message": "Password updated successfully. You can now log in."}


@app.patch("/api/auth/account")
def update_account(payload: AccountUpdateRequest, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        row = db.execute(
            "SELECT id, full_name, email, password_hash, created_at FROM users WHERE id = ?",
            (current_user["id"],),
        ).fetchone()

        next_name = row["full_name"]
        if payload.full_name is not None:
            cleaned = payload.full_name.strip()
            if len(cleaned) < 2 or len(cleaned) > 80:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Full name must be between 2 and 80 characters.",
                )
            next_name = cleaned

        next_hash = row["password_hash"]
        if payload.new_password:
            if not payload.current_password or not verify_password(
                payload.current_password, row["password_hash"]
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Current password is incorrect.",
                )
            next_hash = hash_password(validate_password(payload.new_password))

        db.execute(
            "UPDATE users SET full_name = ?, password_hash = ? WHERE id = ?",
            (next_name, next_hash, current_user["id"]),
        )

    return {
        "user": {
            "id": row["id"],
            "full_name": next_name,
            "email": row["email"],
            "created_at": row["created_at"],
        }
    }


@app.get("/api/voices")
def list_user_voices(current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        rows = db.execute(
            "SELECT * FROM voice_profiles WHERE user_id = ? ORDER BY rowid DESC",
            (current_user["id"],),
        ).fetchall()
    return {"voices": [_serialize_voice(r) for r in rows]}


@app.post("/api/voices", status_code=status.HTTP_201_CREATED)
async def create_voice_profile(
    file: UploadFile = File(...),
    name: str = Form(...),
    language: str = Form("English"),
    duration: int = Form(1),
    format: str = Form("WAV"),
    noise_reduction_planned: bool = Form(True),
    consent_verified: bool = Form(False),
    current_user: dict = Depends(get_current_user),
):
    cleaned_name = (name or "").strip()
    if len(cleaned_name) < 2 or len(cleaned_name) > 60:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Voice profile name must be between 2 and 60 characters.",
        )

    if not consent_verified:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Explicit speaker consent confirmation is required.",
        )

    ext = Path(file.filename or "audio.wav").suffix.lstrip(".").lower() or "wav"
    if ext not in ALLOWED_AUDIO_EXTS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unsupported audio format '.{ext}'.",
        )

    content = await file.read()
    if len(content) == 0 or len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Audio file must be between 1 byte and 50 MB.",
        )

    voice_id = f"user-{uuid.uuid4().hex[:12]}"
    user_dir = UPLOAD_DIR / current_user["id"]
    user_dir.mkdir(parents=True, exist_ok=True)
    dest_path = user_dir / f"{voice_id}.{ext}"
    dest_path.write_bytes(content)

    created_at = datetime.now(timezone.utc).date().isoformat()
    size_kb = max(1, round(len(content) / 1024))
    quality_note = f"{size_kb} KB · Protected speaker profile"
    clean_fmt = (format or ext.upper()).upper()[:12]

    with get_db() as db:
        db.execute(
            """
            INSERT INTO voice_profiles (
                id, user_id, name, language, duration, format, sample_rate,
                quality_note, file_path, consent_verified, noise_reduction_planned, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                voice_id,
                current_user["id"],
                cleaned_name,
                language,
                max(1, int(duration)),
                clean_fmt,
                "48 kHz",
                quality_note,
                str(dest_path),
                1,
                1 if noise_reduction_planned else 0,
                created_at,
            ),
        )
        _log_activity(
            db,
            current_user["id"],
            f"Created voice profile: {cleaned_name}",
            f"{clean_fmt} · {language}",
            "profile",
        )
        row = db.execute("SELECT * FROM voice_profiles WHERE id = ?", (voice_id,)).fetchone()

    return {"voice": _serialize_voice(row)}


@app.get("/api/voices/{voice_id}/audio")
def stream_voice_audio(voice_id: str, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        row = db.execute(
            "SELECT file_path, user_id FROM voice_profiles WHERE id = ?",
            (voice_id,),
        ).fetchone()

    if not row or row["user_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voice clip not found.")

    audio_path = Path(row["file_path"])
    if not audio_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file missing.")

    return FileResponse(audio_path)


@app.patch("/api/voices/{voice_id}")
def rename_voice(
    voice_id: str,
    payload: RenameVoiceRequest,
    current_user: dict = Depends(get_current_user),
):
    next_name = (payload.name or "").strip()
    if len(next_name) < 2 or len(next_name) > 60:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Voice profile name must be between 2 and 60 characters.",
        )

    with get_db() as db:
        row = db.execute(
            "SELECT * FROM voice_profiles WHERE id = ? AND user_id = ?",
            (voice_id, current_user["id"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voice not found.")

        db.execute("UPDATE voice_profiles SET name = ? WHERE id = ?", (next_name, voice_id))
        _log_activity(
            db,
            current_user["id"],
            f"Renamed voice profile to {next_name}",
            "Account library updated",
            "profile",
        )
        updated = db.execute("SELECT * FROM voice_profiles WHERE id = ?", (voice_id,)).fetchone()

    return {"voice": _serialize_voice(updated)}


@app.delete("/api/voices/{voice_id}")
def delete_voice(voice_id: str, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        row = db.execute(
            "SELECT id, name, file_path FROM voice_profiles WHERE id = ? AND user_id = ?",
            (voice_id, current_user["id"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voice not found.")

        db.execute("DELETE FROM voice_profiles WHERE id = ?", (voice_id,))
        _log_activity(
            db,
            current_user["id"],
            f"Deleted voice profile: {row['name']}",
            "Removed from account library",
            "system",
        )

    audio_path = Path(row["file_path"])
    if audio_path.exists():
        audio_path.unlink(missing_ok=True)

    return {"ok": True}


@app.delete("/api/voices")
def clear_user_voices(current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        rows = db.execute(
            "SELECT file_path FROM voice_profiles WHERE user_id = ?",
            (current_user["id"],),
        ).fetchall()
        db.execute("DELETE FROM voice_profiles WHERE user_id = ?", (current_user["id"],))
        _log_activity(
            db,
            current_user["id"],
            "Cleared user voice profiles",
            "Sample voices preserved",
            "system",
        )

    for row in rows:
        Path(row["file_path"]).unlink(missing_ok=True)

    return {"ok": True}


@app.get("/api/activity")
def list_activity(current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        rows = db.execute(
            "SELECT id, title, detail, type, timestamp FROM activity_logs WHERE user_id = ? ORDER BY rowid DESC LIMIT 20",
            (current_user["id"],),
        ).fetchall()
    return {
        "activity": [
            {
                "id": r["id"],
                "title": r["title"],
                "detail": r["detail"],
                "type": r["type"],
                "timestamp": r["timestamp"],
                "isDemo": False,
            }
            for r in rows
        ]
    }
