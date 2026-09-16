from __future__ import annotations

import json
import sqlite3
import time
from typing import Annotated

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel

from db import get_db
from routers.auth import get_current_user

router = APIRouter(prefix="/data/sensor", tags=["sensor"])

VALID_LABELS = {"walking", "running", "cycling", "sitting", "standing", "other"}


class SensorSample(BaseModel):
    x: float
    y: float
    z: float
    timestamp: int


class SensorWindow(BaseModel):
    activity_label: str
    samples: list[SensorSample]


class SensorWindowOut(BaseModel):
    id: int
    sample_count: int


@router.post("", response_model=SensorWindowOut, status_code=status.HTTP_201_CREATED)
def upload_sensor_window(
    data: SensorWindow,
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
):
    label = data.activity_label if data.activity_label in VALID_LABELS else "other"
    samples_json = json.dumps([s.model_dump() for s in data.samples])
    cur = db.execute(
        """
        INSERT INTO sensor_windows (user_id, activity_label, samples, sample_count, recorded_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (current_user["id"], label, samples_json, len(data.samples), int(time.time())),
    )
    db.commit()
    return {"id": cur.lastrowid, "sample_count": len(data.samples)}


@router.get("", response_model=list[dict])
def list_sensor_windows(
    current_user: Annotated[sqlite3.Row, Depends(get_current_user)],
    db: Annotated[sqlite3.Connection, Depends(get_db)],
):
    rows = db.execute(
        "SELECT id, activity_label, sample_count, recorded_at FROM sensor_windows WHERE user_id = ? ORDER BY recorded_at DESC",
        (current_user["id"],),
    ).fetchall()
    return [dict(r) for r in rows]
