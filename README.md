# Resona — Continuous 3D Audio Universe

**Resona** is an AI-powered voice cloning and real-time multilingual voice conversion platform built as a continuous 3D spatial web experience with a FastAPI, Firebase Auth, and MongoDB Atlas backend.

---

## Architecture

- **Frontend (`src/`)**: React 19, Vite, JavaScript (ES6+), Three.js, `@react-three/fiber`, `@react-three/drei`, GSAP ScrollTrigger, Lenis, WaveSurfer.js, and Lucide React.
  - Continuous 5-scene 3D world (`Universe`, `Voice Studio`, `Voice Library`, `Live Converter`, `Horizon`).
  - Floating **Login**, **Sign Up**, **Forgot Password**, and **Profile** modals integrated directly over the 3D environment (`AuthModal.jsx`, `ProfileModal.jsx`).
  - Avatar menu in `TopHud.jsx` with `Profile`, `Account Settings`, and `Logout` while preserving the user's current 3D section.
- **Backend (`backend/`)**: FastAPI, SQLite (`voxshift.db`), `bcrypt` password hashing, `PyJWT` HS256 `HttpOnly` cookie sessions, and protected audio storage (`backend/storage/voices/`).
  - `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/account`.
  - `/api/voices` (`GET`, `POST`, `PATCH`, `DELETE`, and protected `/api/voices/{id}/audio` streaming).

---

## Local Setup & Commands

### 1. Start FastAPI Backend (port 8000)

```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start Vite Frontend (port 5173, proxies `/api` to `:8000`)

```bash
npm install
npm run dev
```

### 3. Verification

```bash
python backend/test_auth.py
npm run lint
npm run build
```
