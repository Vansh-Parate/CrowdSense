from datetime import datetime, timedelta
from typing import List, Tuple

import numpy as np

import mock_data


def generate_synthetic_samples(hours: int = 24) -> List[Tuple[float, ...]]:
    """Use existing mock_data simulator as a teacher to generate training rows.

    Each row: (wifi, bt, gps_acc, accel_var, hour, dow, density)
    """
    rows: List[Tuple[float, ...]] = []
    now = datetime.now().replace(minute=0, second=0, microsecond=0)

    for h in range(hours):
        t = now + timedelta(hours=h)
        for _ in range(60):  # 60 samples per hour
            mock_data.simulate_tick()
            zones = mock_data.get_zones()
            canteen = next((z for z in zones if z["id"] == "canteen"), zones[0])
            density = canteen["density"]

            # Reverse-engineer plausible sensor readings for the given density.
            wifi = np.clip(np.random.normal(density * 80, 6), 0, 90)
            bt = np.clip(np.random.normal(density * 50, 5), 0, 60)
            gps_acc = np.clip(np.random.normal(5 + density * 25, 4), 3, 40)
            accel_var = np.clip(np.random.normal((1 - density) * 2.8, 0.3), 0.1, 3.0)

            rows.append(
                (
                    float(wifi),
                    float(bt),
                    float(gps_acc),
                    float(accel_var),
                    float(t.hour),
                    float(t.weekday()),
                    float(density),
                )
            )
    return rows

