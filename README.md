# Activity Recognition App

A full-stack app for logging and reviewing physical activities.

## What's built

### Backend — FastAPI + SQLite (`/backend`)

| File | Purpose |
|------|---------|
| `main.py` | FastAPI app entry point, CORS middleware, DB init on startup |
| `db.py` | SQLite schema — `users`, `refresh_tokens`, `activity` tables |
| `routers/auth.py` | Auth endpoints |
| `routers/data.py` | Activity data endpoints |

**Auth endpoints** (`routers/auth.py`):
- `POST /register` — create account, returns access + refresh tokens
- `POST /login` — authenticate, returns tokens
- `GET /me` — current user info (requires auth)
- `POST /token/refresh` — rotate refresh token, issue new pair
- `PUT /me/password` — change password, invalidates all refresh tokens
- `DELETE /me` — delete account

**Data endpoints** (`routers/data.py`):
- `POST /data` — log an activity (type, start/stop Unix timestamps)
- `GET /data` — paginated activity history for the authenticated user

**Security:**
- JWT access tokens (15-minute TTL, HS256)
- UUID refresh tokens stored in DB (7-day TTL, rotated on use)
- Passwords hashed with `pwdlib` (bcrypt)
- Secret key loaded from `Security/.secrets`

### Frontend — vanilla HTML/JS (`/frontend/index.html`)

Single-page card UI with:
- Login / Register tabs
- Dashboard: add activity form (type dropdown + date-time range) and activity history list
- Tokens stored in `localStorage`; auto-refresh on 401 responses
- Labels in Polish (Chodzenie, Bieganie, Rower, Siedzenie, Stanie, Inne)

## Running locally

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --port 8081 --reload
```

Then open `frontend/index.html` directly in a browser. The frontend expects the API at `http://localhost:8081`.

## Running tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

Tests live in `backend/tests/`. They run against a temporary SQLite file and a
test secret, so they never touch `backend/app.db` or `Security/.secrets`.

Two environment variables control this (also usable outside tests):

| Variable | Default |
|----------|---------|
| `APP_DB_PATH` | `backend/app.db` |
| `APP_SECRET_KEY` | contents of `backend/Security/.secrets` |

## What's not done yet

- Activity recognition / ML model integration
- Edit / delete individual activity records
- User-facing password-reset flow
