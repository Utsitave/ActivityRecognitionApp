from __future__ import annotations

import os
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr
from pwdlib import PasswordHash
from db import get_db


def _load_secret_key() -> str:
    """APP_SECRET_KEY if set, otherwise backend/Security/.secrets."""
    env_key = os.environ.get("APP_SECRET_KEY")
    if env_key:
        return env_key
    secrets_file = Path(__file__).resolve().parent.parent / "Security" / ".secrets"
    return secrets_file.read_text(encoding="utf-8").strip()


SECRET_KEY = _load_secret_key()

ALGORITHM = "HS256"
ACCESS_TOKEN_TTL = 15 * 60        # 15 minutes
REFRESH_TOKEN_TTL = 7 * 24 * 3600  # 7 days
DB_PATH = "app.db"

router = APIRouter(tags=["auth"])

password_hash = PasswordHash.recommended()
bearer_scheme = HTTPBearer()


class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UpdatePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    created_at: int


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RegisterResponse(TokenResponse):
    user: UserOut


# =========================
# token helpers
# =========================

def _make_access_token(user_id: int, username: str) -> str:
    now = int(time.time())
    payload = {
        "sub": str(user_id),
        "username": username,
        "iat": now,
        "exp": now + ACCESS_TOKEN_TTL,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def _make_refresh_token(user_id: int, db: sqlite3.Connection) -> str:
    token = str(uuid.uuid4())
    expires_at = int(time.time()) + REFRESH_TOKEN_TTL
    db.execute(
        "INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)",
        (user_id, token, expires_at),
    )
    db.commit()
    return token


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
) -> sqlite3.Row:
    try:
        payload = jwt.decode(
            credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    user = db.execute(
        "SELECT id, username, email, created_at FROM users WHERE id = ?", (user_id,)
    ).fetchone()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found"
        )
    return user


# =========================
# routes
# =========================

@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Annotated[sqlite3.Connection, Depends(get_db)]):
    existing = db.execute(
        "SELECT id FROM users WHERE username = ? OR email = ?",
        (data.username, data.email),
    ).fetchone()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already taken",
        )

    hashed = password_hash.hash(data.password)
    created_at = int(time.time())
    cur = db.execute(
        "INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
        (data.username, data.email, hashed, created_at),
    )
    db.commit()
    user_id = cur.lastrowid

    return {
        "user": {"id": user_id, "username": data.username, "email": data.email, "created_at": created_at},
        "access_token": _make_access_token(user_id, data.username),
        "refresh_token": _make_refresh_token(user_id, db),
    }


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Annotated[sqlite3.Connection, Depends(get_db)]):
    user = db.execute(
        "SELECT id, username, password_hash FROM users WHERE username = ?",
        (data.username,),
    ).fetchone()

    if not user or not password_hash.verify(data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    return {
        "access_token": _make_access_token(user["id"], user["username"]),
        "refresh_token": _make_refresh_token(user["id"], db),
    }


@router.get("/me", response_model=UserOut)
def me(current_user: Annotated[sqlite3.Row, Depends(get_current_user)]):
    return dict(current_user)


@router.post("/token/refresh", response_model=TokenResponse)
def token_refresh(data: RefreshRequest, db: Annotated[sqlite3.Connection, Depends(get_db)]):
    row = db.execute(
        "SELECT user_id, expires_at FROM refresh_tokens WHERE token = ?",
        (data.refresh_token,),
    ).fetchone()

    if not row or row["expires_at"] < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    # rotate: delete old token, issue new pair
    user_id = row["user_id"]
    db.execute("DELETE FROM refresh_tokens WHERE token = ?", (data.refresh_token,))
    db.commit()

    user = db.execute(
        "SELECT username FROM users WHERE id = ?", (user_id,)
    ).fetchone()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return {
        "access_token": _make_access_token(user_id, user["username"]),
        "refresh_token": _make_refresh_token(user_id, db),
    }


@router.put("/me/password", status_code=status.HTTP_204_NO_CONTENT)
def update_password(
    data: UpdatePasswordRequest,
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
):
    row = db.execute(
        "SELECT password_hash FROM users WHERE id = ?", (current_user["id"],)
    ).fetchone()

    if not password_hash.verify(data.current_password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    new_hash = password_hash.hash(data.new_password)
    db.execute(
        "UPDATE users SET password_hash = ? WHERE id = ?",
        (new_hash, current_user["id"]),
    )
    # invalidate all refresh tokens for this user
    db.execute("DELETE FROM refresh_tokens WHERE user_id = ?", (current_user["id"],))
    db.commit()


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
):
    db.execute("DELETE FROM users WHERE id = ?", (current_user["id"],))
    db.commit()
