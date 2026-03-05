from datetime import datetime
from typing import Any, Dict, List

import asyncio
from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

import mock_data
from db import Base, engine, get_session
from model import load_model, predict_density
from models import SensorReading, Zone, ZoneSnapshot

app = FastAPI(title="CrowdSense AI Backend", version="0.1.0")

origins = [
    "http://localhost:5173",
    # Mobile dev / Expo tooling (CORS mainly matters for web previews)
    "http://localhost:8081",
    "http://localhost:19006",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup() -> None:
    # Ensure tables exist (works with Postgres or SQLite fallback).
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    load_model()


@app.get("/api/stats")
async def get_stats() -> Dict[str, Any]:
    mock_data.simulate_tick()
    stats = mock_data.get_stats()
    # Example shape in context.md, but values are dynamic
    return stats


@app.get("/api/zones")
async def get_zones() -> List[Dict[str, Any]]:
    mock_data.simulate_tick()
    zones = mock_data.get_zones()
    return zones


@app.get("/api/predictions/{zone_id}")
async def get_predictions(zone_id: str) -> Dict[str, Any]:
    mock_data.simulate_tick()
    return mock_data.get_predictions(zone_id)


@app.get("/api/alerts")
async def get_alerts() -> List[Dict[str, Any]]:
    mock_data.simulate_tick()
    return mock_data.get_alerts()


@app.get("/api/history/{zone_id}")
async def get_history(zone_id: str) -> Dict[str, Any]:
    mock_data.simulate_tick()
    return mock_data.get_history(zone_id)


def _get_current_zones() -> List[Dict[str, Any]]:
    # Backwards-compatible helper still using mock_data for the web dashboard.
    mock_data.simulate_tick()
    return mock_data.get_zones()


def _status_from_density(density: float) -> str:
    if density < 0.4:
        return "safe"
    if density < 0.7:
        return "moderate"
    if density < 0.85:
        return "warning"
    return "danger"


async def _ensure_zones_seeded(db: AsyncSession) -> None:
    # Seed canonical zones table once so mobile + web agree on identities.
    result = await db.execute(select(Zone.id))
    if result.first():
        return
    seed = [
        Zone(id="canteen", name="Main Canteen", capacity=120),
        Zone(id="gate_a", name="Gate A Entrance", capacity=80),
        Zone(id="auditorium", name="Auditorium Lobby", capacity=200),
        Zone(id="library", name="Library Block", capacity=90),
    ]
    db.add_all(seed)
    await db.commit()


@app.post("/api/mobile/sync")
async def mobile_sync(payload: Dict[str, Any], db: AsyncSession = Depends(get_session)) -> Dict[str, Any]:
    """Accept batch sensor readings from app, persist them, and return a fresh zone snapshot."""
    readings = payload.get("readings", []) or []

    await _ensure_zones_seeded(db)

    sensor_objs: List[SensorReading] = []
    for r in readings:
        sensor_objs.append(
            SensorReading(
                zone_id=r.get("zoneId", "canteen"),
                wifi=r.get("wifi"),
                bt=r.get("bt"),
                gps_acc=r.get("gpsAcc"),
                accel_var=r.get("accelVar"),
                raw=r,
            )
        )
    if sensor_objs:
        db.add_all(sensor_objs)
        await db.commit()

    # Build simple snapshot from latest sensor readings per zone.
    zones_q = await db.execute(select(Zone))
    zones = zones_q.scalars().all()
    snapshot: List[Dict[str, Any]] = []
    for z in zones:
        latest_q = await db.execute(
            select(SensorReading)
            .where(SensorReading.zone_id == z.id)
            .order_by(SensorReading.created_at.desc())
            .limit(20)
        )
        samples = latest_q.scalars().all()
        if not samples:
            continue
        avg_wifi = sum(s.wifi or 0 for s in samples) / len(samples)
        density = max(0.05, min(0.98, avg_wifi / 80.0))
        count = int(density * z.capacity)
        status = _status_from_density(density)

        snapshot.append(
            {
                "id": z.id,
                "name": z.name,
                "capacity": z.capacity,
                "count": count,
                "density": round(density, 2),
                "status": status,
            }
        )
        db.add(ZoneSnapshot(zone_id=z.id, count=count, density=density, status=status))

    if snapshot:
        await db.commit()

    return {
        "accepted": len(readings),
        "zone_snapshot": {"zones": snapshot, "cached_at": datetime.now().isoformat(), "valid_for_minutes": 15},
        "model_update": None,
    }


@app.get("/api/mobile/zones/cached")
async def mobile_zones_cached(db: AsyncSession = Depends(get_session)) -> Dict[str, Any]:
    """Zone data packaged for offline caching.

    Strategy:
    - Always start from the simulated zones (_get_current_zones) so all 4 zones have
      organic, different densities (good for demo).
    - Overlay DB snapshots for any zones that have real readings, so canteen can
      reflect on-device data without flattening everything else to a default.
    """
    await _ensure_zones_seeded(db)

    # Baseline from simulator (ensures all zones present and lively).
    base = {z["id"]: z for z in _get_current_zones()}

    # Latest snapshot per zone from DB.
    latest_subq = (
        select(
            ZoneSnapshot.zone_id,
            func.max(ZoneSnapshot.created_at).label("max_ts"),
        )
        .group_by(ZoneSnapshot.zone_id)
        .subquery()
    )

    join_q = (
        select(ZoneSnapshot, Zone)
        .join(
            latest_subq,
            (ZoneSnapshot.zone_id == latest_subq.c.zone_id)
            & (ZoneSnapshot.created_at == latest_subq.c.max_ts),
        )
        .join(Zone, Zone.id == ZoneSnapshot.zone_id)
    )
    rows = (await db.execute(join_q)).all()

    for snap, zone in rows:
        base[zone.id] = {
            "id": zone.id,
            "name": zone.name,
            "capacity": zone.capacity,
            "count": snap.count,
            "density": round(snap.density, 2),
            "status": snap.status,
        }

    zones_out = list(base.values())
    return {
        "zones": zones_out,
        "cached_at": datetime.now().isoformat(),
        "valid_for_minutes": 15,
    }


@app.get("/api/mobile/model/latest")
async def mobile_model_latest() -> Dict[str, Any]:
    return {
        "version": "2.1.0",
        "size_bytes": 1843200,
        "accuracy": 0.942,
        "training_sources": ["sensor_patterns", "cctv_heatmaps", "smartcard_data"],
        "updated_at": "2026-03-01T08:00:00",
    }


class PredictBody(BaseModel):
    wifi: int
    bt: int
    gps_acc: float
    accel_var: float
    hour: int
    dow: int


@app.post("/api/mobile/predict")
async def mobile_predict(body: PredictBody) -> Dict[str, Any]:
    density = predict_density(
        wifi=body.wifi,
        bt=body.bt,
        gps_acc=body.gps_acc,
        accel_var=body.accel_var,
        hour=body.hour,
        dow=body.dow,
    )
    status = _status_from_density(density)
    return {"density": density, "status": status}


@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket) -> None:
    """
    Broadcast a detection-style update every ~3 seconds.

    Shape:
    {
      "type": "detection_update",
      "zone_id": "canteen",
      "count": 89,
      "frame_rate": 28.4,
      "timestamp": "13:42:07"
    }
    """

    await ws.accept()
    try:
        while True:
            mock_data.simulate_tick()
            zones = mock_data.get_zones()
            canteen = next((z for z in zones if z["id"] == "canteen"), zones[0])
            payload = {
                "type": "detection_update",
                "zone_id": canteen["id"],
                "count": canteen["count"],
                "frame_rate": 28.4,
                "timestamp": datetime.now().strftime("%H:%M:%S"),
            }
            await ws.send_json(payload)
            await asyncio.sleep(3.0)
    except WebSocketDisconnect:
        return
    except Exception:
        # Do not crash the server on WS loop errors
        try:
            await ws.close()
        except Exception:
            pass


@app.get("/health")
async def health() -> JSONResponse:
    return JSONResponse({"status": "ok", "timestamp": datetime.now().isoformat()})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

