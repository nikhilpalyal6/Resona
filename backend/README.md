# Resona — Backend (Phase 3: Firebase Auth + MongoDB Atlas)

Modular FastAPI backend powered by **MongoDB Atlas** (`pymongo` `AsyncMongoClient`) and **Firebase Authentication** (`firebase-admin` ID token verification).

> **Note on legacy Phase-1 files**: The prototype files at the root of `backend/` (`main.py`, `config.py`, `database.py`, `security.py`, `test_auth.py`, `voxshift.db`) remain untouched for reference, while the active backend lives in `backend/app/`.

---

## Tech Stack

- **Python**: 3.11+ (verified on Python 3.12.8)
- **Web Framework**: FastAPI + Uvicorn (ASGI)
- **Database**: MongoDB Atlas via `pymongo` (`AsyncMongoClient`)
- **Authentication**: Firebase Authentication (frontend Web SDK) + Firebase Admin SDK (backend ID token verification)
- **Validation & Settings**: Pydantic v2 + `pydantic-settings` + `python-dotenv`
- **Testing**: Pytest + `httpx` (`TestClient`)

---

## Environment Variables

### Backend (`backend/.env`)

Copy [backend/.env.example](file:///d:/VoxShift%20AI/backend/.env.example) to `backend/.env` (never commit `.env`):

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas `mongodb+srv://...` connection string |
| `MONGODB_DATABASE` | No | Database name (defaults to URI path or `voxshift_ai`) |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID for Admin SDK |
| `FIREBASE_CLIENT_EMAIL` | Yes* | Service account client email |
| `FIREBASE_PRIVATE_KEY` | Yes* | Service account PEM private key (newlines escaped as `\n`) |
| `FIREBASE_ADMIN_CREDENTIALS` | Optional | Alternative path to a service account JSON file |
| `CORS_ORIGINS` | Yes | Comma-separated or JSON array of allowed frontend origins |
| `STORAGE_PATH` | No | Local audio storage root (defaults to `./storage`) |
| `ENVIRONMENT` | No | `development`, `staging`, or `production` |
| `LOG_LEVEL` | No | `DEBUG`, `INFO`, `WARNING`, `ERROR`, or `CRITICAL` |

*Either `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` or `FIREBASE_ADMIN_CREDENTIALS` is required.

### Frontend (`/.env` at project root)

Copy [/.env.example](file:///d:/VoxShift%20AI/.env.example) to `.env` in the repository root and set your **public** Firebase Web App configuration:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

> **Security rule**: Never put `FIREBASE_PRIVATE_KEY` or `FIREBASE_CLIENT_EMAIL` in any `VITE_*` frontend variable.

---

## Firebase & MongoDB Atlas Setup

### 1. Firebase Project & Admin SDK
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication -> Sign-in method -> Email/Password**.
3. Register a **Web App** in Project Settings and copy its public `firebaseConfig` values into the root `.env` (`VITE_FIREBASE_*`).
4. Go to **Project Settings -> Service accounts -> Generate new private key**, and place `project_id`, `client_email`, and `private_key` into `backend/.env` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).

### 2. MongoDB Atlas
1. Create a cluster in [MongoDB Atlas](https://cloud.mongodb.com/) and a database user with read/write access.
2. Allow your development IP in **Network Access**.
3. Copy the `mongodb+srv://...` driver URI into `MONGODB_URI` in `backend/.env`.
4. On startup, FastAPI connects via `AsyncMongoClient`, pings the cluster, and creates indexes for:
   - `users` (`uq_users_firebase_uid`, `uq_users_email`, `ix_users_active_created`)
   - `voice_profiles` (`ix_voice_profiles_user_created`, `ix_voice_profiles_status`)
   - `conversion_sessions` (`ix_conversion_sessions_user_created`, `ix_conversion_sessions_voice_profile`, `ix_conversion_sessions_status`)

---

## Running Locally (Windows PowerShell)

### Backend

```powershell
cd "d:\VoxShift AI\backend"
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

- **Swagger UI**: `http://127.0.0.1:8000/docs`
- **Health**: `http://127.0.0.1:8000/api/health`
- **Database Health**: `http://127.0.0.1:8000/api/health/database`

### Frontend (new terminal)

```powershell
cd "d:\VoxShift AI"
npm install
npm run dev
```

Vite runs on `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Implemented API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Application health & version metadata |
| `GET` | `/api/health/database` | Public | Live MongoDB Atlas ping check |
| `GET` | `/api/auth/me` | Bearer ID Token | Verify Firebase token & fetch/provision MongoDB user profile |
| `PATCH` | `/api/auth/me` | Bearer ID Token | Update permitted profile fields (`full_name`, `profile_image_url`) |
| `GET` | `/api/voices` | Bearer ID Token | List voice profiles owned by authenticated user |
| `GET` | `/api/voices/{voice_id}` | Bearer ID Token | Get owned voice profile (`404` for other users) |
| `POST` | `/api/voices` | Bearer ID Token | Deferred to Phase 4 (`501`) |
| `GET` | `/api/converter/sessions` | Bearer ID Token | List conversion sessions owned by authenticated user |
| `GET` | `/api/converter/sessions/{session_id}` | Bearer ID Token | Get owned conversion session (`404` for other users) |
| `POST` | `/api/converter/sessions` | Bearer ID Token | Deferred to Phase 4 (`501`) |
| `GET` | `/api/horizon/overview` | Bearer ID Token | Deferred to Phase 5 (`501`) |
| `GET` | `/api/horizon/activity` | Bearer ID Token | Deferred to Phase 5 (`501`) |

---

## Running Tests

### Backend (Pytest)

```powershell
cd "d:\VoxShift AI\backend"
python -m pytest -v
```

### Frontend (Lint & Production Build)

```powershell
cd "d:\VoxShift AI"
npm run lint
npm run build
```
