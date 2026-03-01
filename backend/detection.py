from __future__ import annotations

import time
from typing import Any, Dict, List

import numpy as np

try:
    import cv2  # type: ignore
except Exception:  # pragma: no cover - optional dependency
    cv2 = None  # type: ignore

try:
    from ultralytics import YOLO  # type: ignore
except Exception:  # pragma: no cover - optional dependency
    YOLO = None  # type: ignore


_YOLO_MODEL = None


def _load_model() -> None:
    """
    Best-effort YOLOv8 model load.

    This should never crash the app. If anything fails (no GPU, no weights,
    no ultralytics), we silently fall back to mock detections.
    """
    global _YOLO_MODEL
    if YOLO is None or _YOLO_MODEL is not None:
        return

    try:
        # Use the small model for faster demos; weights download if available.
        _YOLO_MODEL = YOLO("yolov8n.pt")
    except Exception:
        _YOLO_MODEL = None


def _mock_detection() -> Dict[str, Any]:
    """
    Lightweight mock detection result.

    Returns a few pseudo-random boxes to make the frontend canvas feel alive.
    """
    start = time.perf_counter()
    people = 8
    boxes: List[Dict[str, float]] = []
    for i in range(people):
        # These coordinates are normalized [0,1] for width/height; the frontend
        # can map them into canvas space if desired.
        x1 = 0.05 + 0.1 * i
        y1 = 0.2 + 0.02 * i
        x2 = x1 + 0.06
        y2 = y1 + 0.12
        boxes.append(
            {
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
                "confidence": 0.9,
            }
        )

    elapsed = time.perf_counter() - start
    fps = 1.0 / elapsed if elapsed > 0 else 25.0
    return {"count": len(boxes), "boxes": boxes, "fps": round(fps, 1)}


def detect_frame(image_bytes: bytes) -> Dict[str, Any]:
    """
    Detect people in a frame.

    Shape: {"count": int, "boxes": list, "fps": float}

    - Tries YOLOv8 if available.
    - Silently falls back to a deterministic mock if anything fails.
    """
    _load_model()
    start = time.perf_counter()

    if _YOLO_MODEL is None or cv2 is None:
        return _mock_detection()

    try:
        # Decode image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return _mock_detection()

        results = _YOLO_MODEL(img, verbose=False)
        boxes: List[Dict[str, float]] = []

        for r in results:
            if not hasattr(r, "boxes"):
                continue
            for b in r.boxes:
                # xyxy format
                x1, y1, x2, y2 = b.xyxy[0].tolist()
                conf = float(b.conf[0])
                h, w = img.shape[:2]
                boxes.append(
                    {
                        "x1": x1 / w,
                        "y1": y1 / h,
                        "x2": x2 / w,
                        "y2": y2 / h,
                        "confidence": round(conf, 2),
                    }
                )

        elapsed = time.perf_counter() - start
        fps = 1.0 / elapsed if elapsed > 0 else 25.0

        return {
            "count": len(boxes),
            "boxes": boxes,
            "fps": round(fps, 1),
        }
    except Exception:
        # Absolutely never crash the backend on detection errors.
        return _mock_detection()

