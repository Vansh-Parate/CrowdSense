from pathlib import Path

import torch
import torch.nn as nn


class CrowdNet(nn.Module):
    def __init__(self) -> None:
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(6, 32),
            nn.ReLU(),
            nn.Linear(32, 32),
            nn.ReLU(),
            nn.Linear(32, 1),
            nn.Sigmoid(),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


MODEL_PATH = Path(__file__).parent / "crowdnet.pt"
model = CrowdNet()


def load_model() -> None:
    """Load model weights from disk if available."""
    global model
    if MODEL_PATH.exists():
        state = torch.load(MODEL_PATH, map_location="cpu")
        model.load_state_dict(state)
    model.eval()


@torch.no_grad()
def predict_density(
    wifi: int,
    bt: int,
    gps_acc: float,
    accel_var: float,
    hour: int,
    dow: int,
) -> float:
    """Return density in [0,1] using the PyTorch model or a simple heuristic."""
    if any(p.requires_grad for p in model.parameters()):
        # Untrained model – fall back to heuristic.
        return _heuristic_density(wifi, bt, gps_acc, accel_var)

    x = torch.tensor(
        [
            [
                wifi / 80.0,
                bt / 50.0,
                max(0.0, 1.0 - gps_acc / 30.0),
                max(0.0, 1.0 - accel_var / 3.0),
                hour / 23.0,
                dow / 6.0,
            ]
        ],
        dtype=torch.float32,
    )
    y = model(x).item()
    return float(max(0.05, min(0.98, y)))


def _heuristic_density(wifi: int, bt: int, gps_acc: float, accel_var: float) -> float:
    wifi_n = min(1.0, max(0.0, wifi / 80.0))
    bt_n = min(1.0, max(0.0, bt / 50.0))
    gps_n = max(0.0, 1.0 - gps_acc / 30.0)
    motion = max(0.0, 1.0 - accel_var / 3.0)
    fused = wifi_n * 0.4 + bt_n * 0.35 + gps_n * 0.15 + motion * 0.10
    return float(max(0.05, min(0.98, fused)))

