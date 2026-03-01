# CrowdSense AI

Real-time crowd density prediction system for campus/public spaces. Hack4Innovation 2026 prototype — VESIT Mumbai.

## Tech Stack

- **Frontend:** React + Vite, Tailwind CSS v4, Recharts, Lucide icons
- **Backend:** FastAPI (Python), WebSocket for live updates

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

## Features

- **Dashboard** — Stats, zone heatmap, active alerts, prediction chart, zone cards
- **Live Monitor** — Simulated camera feeds with person detection, zone capacity bars
- **Predictions** — T+15/30/60 summary, LSTM-style forecast chart, AI recommendations
- **Alerts** — Alert history table, threshold config (preview)
- **Demo Mode** — Scripted sequence (sidebar toggle): canteen rises → alert fires → peak → decline

## Data Flow

1. **WebSocket** `ws://localhost:8000/ws/live` — updates every 3 seconds
2. **Polling** — `GET /api/zones` every 5 seconds if WebSocket fails
3. **Offline** — Frontend generates mock data with `Math.sin()` so the UI stays live during presentations

## API Endpoints

| Endpoint | Description |
|---------|-------------|
| `GET /api/stats` | Total people, zones, alerts, avg density |
| `GET /api/zones` | Zone list with count, capacity, density, status |
| `GET /api/predictions/{zone_id}` | LSTM-style predictions + recommendation |
| `GET /api/alerts` | Active alerts |
| `GET /api/history/{zone_id}` | 24 data points (5 min each) |
| `WebSocket /ws/live` | Live detection updates every 3s |

## Project Structure

```
crowdsense/
├── backend/
│   ├── main.py        # FastAPI app, endpoints, WebSocket
│   ├── mock_data.py   # Organic sin()+noise simulation
│   ├── detection.py   # YOLOv8 (optional) / mock fallback
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/  # Sidebar, TopBar, LiveFeed, ZoneHeatmap, etc.
│   │   └── hooks/      # useWebSocket, useCountUp
│   └── package.json
└── context.md         # Full spec
```
