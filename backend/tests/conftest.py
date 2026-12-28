"""Shared fixtures.

The environment variables are set at import time, before any app module is
imported, so the app never touches backend/app.db or the real secrets file.
"""
import os
import tempfile
import uuid
from pathlib import Path

import pytest

_TMP_DIR = tempfile.mkdtemp(prefix="ar-tests-")
os.environ["APP_DB_PATH"] = str(Path(_TMP_DIR) / "test.db")
os.environ["APP_SECRET_KEY"] = "test-secret-key-not-for-production"

from fastapi.testclient import TestClient  # noqa: E402

import db  # noqa: E402
from main import app  # noqa: E402

PASSWORD = "S3cret-pass!"


@pytest.fixture(autouse=True)
def fresh_db():
    """Give every test an empty database."""
    path = Path(db.DB_NAME)
    if path.exists():
        path.unlink()
    db.init_db()
    yield
    if path.exists():
        path.unlink()


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def register_user(client):
    """Register a new unique user; returns (username, register-response JSON)."""

    def _register(username: str | None = None, password: str = PASSWORD):
        username = username or f"user_{uuid.uuid4().hex[:8]}"
        resp = client.post(
            "/register",
            json={"username": username, "email": f"{username}@example.com", "password": password},
        )
        assert resp.status_code == 201, resp.text
        return username, resp.json()

    return _register


def auth_headers(access_token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {access_token}"}


@pytest.fixture
def user_headers(register_user):
    """Auth headers for a freshly registered user."""
    _, body = register_user()
    return auth_headers(body["access_token"])
