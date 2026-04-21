from __future__ import annotations

import sqlite3
import time
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from Security.auth import get_current_user
from db import get_db

router = APIRouter(prefix="/data", tags=["data"])


# =========================
# schemas
# =========================

class ActivityIn(BaseModel):
    activity_type: str
    start_time: int
    stop_time: int


class ActivityOut(ActivityIn):
    id: int
    user_id: int


# =========================
# routes
# =========================

@router.get("", response_model=list[ActivityOut])
def get_activity(
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    rows = db.execute(
        """
        SELECT id, user_id, activity_type, start_time, stop_time
        FROM activity
        WHERE user_id = ?
        ORDER BY start_time DESC
        LIMIT ? OFFSET ?
        """,
        (current_user["id"], limit, offset),
    ).fetchall()
    return [dict(r) for r in rows]


@router.post("", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
def post_activity(
    data: ActivityIn,
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
):
    if data.stop_time <= data.start_time:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="stop_time must be after start_time",
        )

    cur = db.execute(
        """
        INSERT INTO activity (user_id, activity_type, start_time, stop_time)
        VALUES (?, ?, ?, ?)
        """,
        (current_user["id"], data.activity_type, data.start_time, data.stop_time),
    )
    db.commit()

    return {
        "id": cur.lastrowid,
        "user_id": current_user["id"],
        **data.model_dump(),
    }
