from datetime import datetime
from typing import Any, Dict, List

import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import mock_data

app = FastAPI(title="CrowdSense AI Backend", version="0.1.0")

origins = ["http://localhost:5173"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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

