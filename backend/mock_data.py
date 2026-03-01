import math
import random
from datetime import datetime, timedelta
from typing import Dict, List, Tuple


"""
Simple in-memory simulation for crowd data.

Design goals:
- Organic-feeling oscillation using sin() + noise
- Canteen peaks around lunch (12:30–1:30 PM) relative to current time
- Deterministic-enough for a demo but still lively
"""

_TICK: int = 0
_HISTORY_POINTS = 24  # last 2 hours in 5-min buckets

# Base capacities per zone
_ZONES_DEF = {
    "canteen": {
        "name": "Main Canteen",
        "capacity": 120,
    },
    "gate_a": {
        "name": "Gate A Entrance",
        "capacity": 80,
    },
    "auditorium": {
        "name": "Auditorium Lobby",
        "capacity": 200,
    },
    "library": {
        "name": "Library Block",
        "capacity": 90,
    },
}

# History buffer: zone_id -> list[(time_label, count)]
_HISTORY: Dict[str, List[Tuple[str, int]]] = {z: [] for z in _ZONES_DEF.keys()}


def simulate_tick() -> None:
    """Advance the global tick and update history."""
    global _TICK
    _TICK += 1

    now = datetime.now()
    zones = _generate_zones(now)

    # Every tick ~5 minutes for history purposes
    for zone_id, z in zones.items():
        label_time = now - timedelta(minutes=5 * (_HISTORY_POINTS - 1 - (_TICK % _HISTORY_POINTS)))
        label = label_time.strftime("%H:%M")
        series = _HISTORY.setdefault(zone_id, [])
        series.append((label, z["count"]))
        if len(series) > _HISTORY_POINTS:
            series.pop(0)


def _day_fraction(now: datetime) -> float:
    """Return position in day [0,1)."""
    seconds = now.hour * 3600 + now.minute * 60 + now.second
    return seconds / 86400.0


def _canteen_profile(now: datetime) -> float:
    """
    Returns a multiplier ~[0,1] that peaks around lunch (12:30–13:30).
    Use a cosine bump centered at ~0.52 of the day.
    """
    frac = _day_fraction(now)
    # Center at ~12:30 (12.5/24)
    center = 12.5 / 24.0
    width = 3.0 / 24.0  # ~3 hour wide bump
    dist = abs(frac - center)
    if dist > width:
        return 0.3  # baseline outside lunch window
    # Smooth bump inside window
    x = dist / width  # 0..1
    return 0.3 + 0.7 * (0.5 * (1 + math.cos(x * math.pi)))


def _baseline_profile(now: datetime, phase_shift_hours: float = 0.0) -> float:
    """Generic low-amplitude daily variation for non-canteen zones."""
    frac = _day_fraction(now) + phase_shift_hours / 24.0
    angle = 2 * math.pi * frac
    return 0.4 + 0.15 * math.sin(angle)


def _generate_zones(now: datetime) -> Dict[str, Dict]:
    zones: Dict[str, Dict] = {}

    # Global tick-based jitter
    phase = _TICK / 20.0

    for idx, (zone_id, meta) in enumerate(_ZONES_DEF.items()):
        cap = meta["capacity"]

        if zone_id == "canteen":
            base_mult = _canteen_profile(now)
            # Overlay a faster oscillation to feel alive
            osc = 0.1 * math.sin(phase)
        elif zone_id == "library":
            base_mult = _baseline_profile(now, phase_shift_hours=+2.0)
            osc = 0.07 * math.sin(phase * 0.8 + 1.0)
        elif zone_id == "gate_a":
            base_mult = _baseline_profile(now, phase_shift_hours=-2.0)
            osc = 0.09 * math.sin(phase * 1.2 + 0.4)
        else:  # auditorium
            base_mult = _baseline_profile(now, phase_shift_hours=+4.0)
            osc = 0.05 * math.sin(phase * 0.6 + 2.0)

        noise = random.uniform(-0.05, 0.05)
        density = max(0.05, min(0.98, base_mult + osc + noise))
        count = int(density * cap)

        status = _status_from_density(density)
        trend = random.choice(["rising", "stable", "falling"])

        zones[zone_id] = {
            "id": zone_id,
            "name": meta["name"],
            "count": count,
            "capacity": cap,
            "density": round(density, 2),
            "status": status,
            "trend": trend,
        }

    return zones


def _status_from_density(density: float) -> str:
    if density < 0.4:
        return "safe"
    if density < 0.7:
        return "moderate"
    if density < 0.85:
        return "warning"
    return "danger"


def get_zones() -> List[Dict]:
    now = datetime.now()
    zones = _generate_zones(now)
    return list(zones.values())


def get_stats() -> Dict:
    zones = get_zones()
    total_people = sum(z["count"] for z in zones)
    zones_monitored = len(zones)
    avg_density = round(sum(z["density"] for z in zones) / max(1, zones_monitored), 2)

    alerts = [z for z in zones if z["status"] in {"warning", "danger"}]
    return {
        "total_people": total_people,
        "zones_monitored": zones_monitored,
        "alerts_active": len(alerts),
        "avg_density": avg_density,
        "timestamp": datetime.now().isoformat(timespec="seconds"),
    }


def get_predictions(zone_id: str) -> Dict:
    zones = {z["id"]: z for z in get_zones()}
    zone = zones.get(zone_id)
    if not zone:
        # Fallback to canteen as demo hero
        zone = zones.get("canteen") or next(iter(zones.values()))
        zone_id = zone["id"]

    current = zone["count"]
    capacity = zone["capacity"]

    # Simple forward projection using sin + linear drift up then down
    predictions = []
    peak_count = current
    peak_minutes = 0

    for idx, minutes_ahead in enumerate([0, 5, 10, 15, 20, 25, 30]):
        t = _TICK + idx
        # Bump up until 20 min, then decay
        if minutes_ahead <= 20:
            drift = 0.02 * minutes_ahead
        else:
            drift = max(0, 0.4 - 0.03 * (minutes_ahead - 20))

        osc = 0.05 * math.sin(t / 4.0)
        factor = max(0.0, 1.0 + drift + osc)
        projected = int(min(capacity * 1.0, current * factor))
        confidence = 0.95 - 0.03 * (minutes_ahead / 5.0)

        if projected > peak_count:
            peak_count = projected
            peak_minutes = minutes_ahead

        predictions.append(
            {
                "minutes_ahead": minutes_ahead,
                "count": projected,
                "confidence": round(max(0.5, confidence), 2),
            }
        )

    recommendation = (
        "Canteen will reach 99% capacity in ~15 minutes. "
        "Recommend redirecting to Block B cafeteria."
        if zone_id == "canteen"
        else f"{zone['name']} is expected to be busy. Consider alternate routes."
    )

    return {
        "zone_id": zone_id,
        "current": current,
        "predictions": predictions,
        "peak_time": f"T+{peak_minutes} min",
        "peak_count": peak_count,
        "recommendation": recommendation,
    }


def get_alerts() -> List[Dict]:
    zones = {z["id"]: z for z in get_zones()}
    canteen = zones.get("canteen")
    alerts: List[Dict] = []

    if canteen and canteen["status"] in {"warning", "danger"}:
        alerts.append(
            {
                "id": "alert_001",
                "zone": canteen["name"],
                "severity": "warning" if canteen["status"] == "warning" else "danger",
                "message": "Canteen approaching capacity — 99% predicted in 15 minutes",
                "triggered_at": (datetime.now() - timedelta(minutes=4)).isoformat(
                    timespec="minutes"
                ),
                "action": "Redirect students to Block B cafeteria",
            }
        )

    return alerts


def get_history(zone_id: str) -> Dict:
    # Ensure some history exists
    if not any(_HISTORY.values()):
        now = datetime.now()
        for i in range(_HISTORY_POINTS):
            t = now - timedelta(minutes=5 * (_HISTORY_POINTS - 1 - i))
            zones = _generate_zones(t)
            for z_id, z in zones.items():
                series = _HISTORY.setdefault(z_id, [])
                series.append((t.strftime("%H:%M"), z["count"]))

    series = _HISTORY.get(zone_id) or _HISTORY.get("canteen") or []
    data = [{"time": label, "count": count} for label, count in series]
    return {"zone_id": zone_id, "data": data}

