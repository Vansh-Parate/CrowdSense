# CrowdSense AI — Cursor Prototype Build Prompt

---

## OVERVIEW

Build a **CrowdSense AI** prototype web application — a real-time crowd density prediction system for campus/public spaces. This is a hackathon prototype (Hack4Innovation 2026, VESIT Mumbai). The demo must show a convincing end-to-end flow: live video feed with person detection → zone density heatmap → LSTM-based crowd forecast → alert notifications.

The tech stack is: **React + Vite (frontend, Tailwind CSS v4) + FastAPI (Python backend)**. No Docker, no Kafka, no Redis — keep it simple and demo-able.

---

## TAILWIND CSS V4 SETUP (critical — follow exactly)

Tailwind v4 has a completely different setup from v3. Do NOT use the old `tailwind.config.js` approach.

### Installation
```bash
cd frontend
npm install tailwindcss @tailwindcss/vite
```

### `vite.config.js`
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
})
```

### `src/index.css`
In Tailwind v4, the entire design system is defined in CSS using `@theme`. There is NO `tailwind.config.js`. Put this at the top of `index.css`:

```css
@import "tailwindcss";
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

@theme {
  /* Color palette — "Midnight Intelligence" */
  --color-bg-base:        #0A0E1A;
  --color-bg-card:        #111827;
  --color-bg-elevated:    #1A2236;
  --color-border:         #1E2D45;
  --color-cyan:           #00D4FF;
  --color-violet:         #7C3AED;
  --color-emerald:        #10B981;
  --color-amber:          #F59E0B;
  --color-danger:         #EF4444;
  --color-text-primary:   #F1F5F9;
  --color-text-secondary: #94A3B8;
  --color-text-muted:     #475569;

  /* Typography */
  --font-sans: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

/* Base styles */
*, *::before, *::after { box-sizing: border-box; }

body {
  background-color: var(--color-bg-base);
  color: var(--color-text-primary);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

/* Custom scrollbar */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--color-bg-base); }
::-webkit-scrollbar-thumb { background: var(--color-border); border-radius: 3px; }

/* Utility classes */
.font-tabular  { font-variant-numeric: tabular-nums; }
.font-mono-data { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

/* Pulse animation for live indicators */
@keyframes pulse-ring {
  0%   { transform: scale(1); opacity: 1; }
  100% { transform: scale(2.5); opacity: 0; }
}

@keyframes slide-down {
  from { transform: translateY(-100%); opacity: 0; }
  to   { transform: translateY(0);     opacity: 1; }
}

@keyframes shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position:  200% 0; }
}

.live-dot {
  position: relative;
  display: inline-block;
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--color-emerald);
}
.live-dot::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--color-emerald);
  animation: pulse-ring 1.5s ease-out infinite;
}

.alert-slide-down { animation: slide-down 0.3s ease forwards; }

.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-bg-elevated) 25%,
    var(--color-border) 50%,
    var(--color-bg-elevated) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
```

### Using Tailwind v4 in JSX
Custom theme tokens become utilities automatically:
- `bg-bg-base`, `bg-bg-card`, `bg-bg-elevated`
- `border-border`
- `text-cyan`, `text-violet`, `text-emerald`, `text-amber`, `text-danger`
- `text-text-primary`, `text-text-secondary`, `text-text-muted`
- `font-sans`, `font-mono`

Opacity modifier syntax (v4): `bg-cyan/10`, `text-danger/80`, `border-cyan/20`

---

## DESIGN SYSTEM

### Color Palette — "Midnight Intelligence"
```
Background:        #0A0E1A  → bg-bg-base
Surface cards:     #111827  → bg-bg-card
Surface elevated:  #1A2236  → bg-bg-elevated
Border/divider:    #1E2D45  → border-border
Primary accent:    #00D4FF  → text-cyan / bg-cyan
Secondary accent:  #7C3AED  → text-violet / bg-violet
Success/safe:      #10B981  → text-emerald / bg-emerald
Warning:           #F59E0B  → text-amber / bg-amber
Danger:            #EF4444  → text-danger / bg-danger
Text primary:      #F1F5F9  → text-text-primary
Text secondary:    #94A3B8  → text-text-secondary
Text muted:        #475569  → text-text-muted
```

### Typography Classes
```
Page titles:      text-2xl font-bold text-text-primary
Section headers:  text-xs font-semibold text-text-secondary uppercase tracking-widest
Body text:        text-sm text-text-primary
Muted text:       text-sm text-text-muted
Stat numbers:     text-4xl font-bold font-tabular text-text-primary
Timestamps:       font-mono-data text-xs text-text-secondary
FPS counters:     font-mono-data text-xs text-cyan
```

### Card Base Class (use consistently on every card)
```jsx
className="bg-bg-card border border-border rounded-[12px] p-5"
```

### Button Styles
```jsx
// Primary CTA (pill)
className="bg-cyan text-bg-base text-sm font-semibold px-5 py-2 rounded-full hover:opacity-90 transition-opacity"

// Secondary
className="border border-border text-text-secondary text-sm px-4 py-1.5 rounded-lg hover:border-cyan hover:text-cyan transition-colors"

// Danger outline (pill)
className="border border-danger text-danger text-sm px-4 py-1.5 rounded-full hover:bg-danger/10 transition-colors"
```

### Layout Principles
- Minimalist dark dashboard — inspired by Grafana / Linear / Vercel
- No shadows — use `border border-border` instead
- Smooth transitions: `transition-all duration-200`
- No gradient text — solid colors only
- Glassmorphism ONLY for the alert banner: `backdrop-blur-md bg-danger/10`

---

## FILE STRUCTURE

```
crowdsense/
├── backend/
│   ├── main.py
│   ├── mock_data.py
│   ├── detection.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── TopBar.jsx
│   │   │   ├── LiveFeed.jsx
│   │   │   ├── ZoneHeatmap.jsx
│   │   │   ├── PredictionChart.jsx
│   │   │   ├── AlertBanner.jsx
│   │   │   ├── StatsRow.jsx
│   │   │   └── ZoneCard.jsx
│   │   └── hooks/
│   │       ├── useWebSocket.js
│   │       └── useCountUp.js
│   ├── package.json
│   └── vite.config.js
```

---

## BACKEND — `backend/main.py`

Build a FastAPI server. Enable CORS for `http://localhost:5173`.

### Endpoints

**`GET /api/stats`**
```json
{
  "total_people": 142,
  "zones_monitored": 4,
  "alerts_active": 1,
  "avg_density": 0.67,
  "timestamp": "2026-03-01T13:42:00"
}
```

**`GET /api/zones`**
```json
[
  { "id": "canteen",    "name": "Main Canteen",     "count": 87, "capacity": 120, "density": 0.72, "status": "warning",  "trend": "rising"  },
  { "id": "gate_a",    "name": "Gate A Entrance",   "count": 23, "capacity": 80,  "density": 0.29, "status": "safe",     "trend": "stable"  },
  { "id": "auditorium","name": "Auditorium Lobby",  "count": 15, "capacity": 200, "density": 0.08, "status": "safe",     "trend": "falling" },
  { "id": "library",   "name": "Library Block",     "count": 47, "capacity": 90,  "density": 0.52, "status": "moderate","trend": "rising"  }
]
```

**`GET /api/predictions/{zone_id}`**
```json
{
  "zone_id": "canteen",
  "current": 87,
  "predictions": [
    { "minutes_ahead": 0,  "count": 87,  "confidence": 0.95 },
    { "minutes_ahead": 5,  "count": 94,  "confidence": 0.93 },
    { "minutes_ahead": 10, "count": 108, "confidence": 0.90 },
    { "minutes_ahead": 15, "count": 117, "confidence": 0.86 },
    { "minutes_ahead": 20, "count": 119, "confidence": 0.82 },
    { "minutes_ahead": 25, "count": 113, "confidence": 0.78 },
    { "minutes_ahead": 30, "count": 101, "confidence": 0.74 }
  ],
  "peak_time": "T+15 min",
  "peak_count": 119,
  "recommendation": "Canteen will reach 99% capacity in ~15 minutes. Recommend redirecting to Block B cafeteria."
}
```

**`GET /api/alerts`**
```json
[
  {
    "id": "alert_001",
    "zone": "Main Canteen",
    "severity": "warning",
    "message": "Canteen approaching capacity — 99% predicted in 15 minutes",
    "triggered_at": "2026-03-01T13:38:00",
    "action": "Redirect students to Block B cafeteria"
  }
]
```

**`GET /api/history/{zone_id}`**
Returns 24 data points (one per 5 min) for the last 2 hours:
```json
{ "zone_id": "canteen", "data": [{ "time": "11:45", "count": 45 }, ...] }
```

**`WebSocket /ws/live`**
Broadcasts every 3 seconds:
```json
{ "type": "detection_update", "zone_id": "canteen", "count": 89, "frame_rate": 28.4, "timestamp": "13:42:07" }
```

### `mock_data.py`
- Use `math.sin()` + `random.uniform(-2, 2)` for organic oscillation
- Canteen peaks around lunch (12:30–1:30 PM relative to current time)
- `simulate_tick()` advances a global counter so data slowly evolves
- Status thresholds: `< 0.4` safe, `0.4–0.7` moderate, `0.7–0.85` warning, `> 0.85` danger

### `detection.py`
- Try `from ultralytics import YOLO` — silently fall back to mock if unavailable
- Expose `detect_frame(image_bytes) -> {"count": int, "boxes": list, "fps": float}`

---

## FRONTEND — Component Specs

### `App.jsx` — Layout
```jsx
<div className="flex h-screen bg-bg-base overflow-hidden">
  <Sidebar activePage={page} onNavigate={setPage} demoMode={demoMode} onToggleDemo={...} />
  <div className="flex flex-col flex-1 overflow-hidden">
    <TopBar page={page} alertCount={alerts.length} />
    <main className="flex-1 overflow-y-auto p-6">
      {/* render active view */}
    </main>
  </div>
</div>
```

### `Sidebar.jsx`
```
Outer: w-60 bg-bg-card border-r border-border flex flex-col h-full shrink-0

Top — logo area (px-6 py-5):
  - Inline SVG wave/crowd icon (~28px, stroke #00D4FF)
  - "CrowdSense" font-bold text-lg text-text-primary
  - "AI" badge: bg-cyan/10 text-cyan text-xs px-1.5 py-0.5 rounded ml-1

Nav section (flex-1 mt-8):
  - "NAVIGATION" section label: text-xs font-semibold text-text-muted uppercase tracking-widest px-6 mb-2
  - 5 nav items: Dashboard | Live Monitor | Predictions | Alerts | Settings
    Each item: flex items-center gap-3 px-6 py-2.5 text-sm cursor-pointer transition-colors
    Inactive: text-text-secondary hover:text-text-primary hover:bg-bg-elevated
    Active:   text-cyan bg-cyan/5 border-l-2 border-cyan font-medium

Bottom:
  - Divider: border-t border-border mx-4 mb-4
  - Campus status card: mx-4 mb-3 bg-bg-elevated rounded-lg p-3
      Row 1: "VESIT Campus" text-xs font-semibold text-text-secondary
      Row 2: <span class="live-dot mr-2" /> "4 zones active" text-xs text-emerald
  - Live clock: text-center font-mono-data text-sm text-text-muted pb-3 (updates every second)
  - Demo Mode toggle (bottom px-4 pb-4):
      flex items-center justify-between text-xs text-text-muted
      Toggle switch: w-8 h-4 rounded-full relative cursor-pointer
        OFF: bg-bg-elevated / ON: bg-cyan
        Knob: absolute w-3 h-3 rounded-full bg-white transition-transform
              OFF: translate-x-0.5 / ON: translate-x-4.5
```

### `TopBar.jsx`
```
h-15 bg-bg-card border-b border-border flex items-center justify-between px-6 shrink-0

Left:
  - Page title: text-lg font-semibold text-text-primary
  - "/ {page}" breadcrumb: text-text-muted text-sm ml-2

Right (flex items-center gap-4):
  - Status pill: bg-emerald/10 text-emerald text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5
    <span class="live-dot scale-75" /> "All Systems Operational"
  - Bell icon (lucide, 18px, text-text-secondary) in relative div
    If alerts: badge absolute -top-1 -right-1 bg-danger text-white text-[10px] w-4 h-4 rounded-full
```

### `StatsRow.jsx`
```
grid grid-cols-4 gap-4

Card (bg-bg-card border border-border rounded-[12px] p-5):
  Top: flex items-start justify-between
    - Icon square: w-9 h-9 rounded-lg flex items-center justify-center
      Card 1: bg-cyan/10,   icon text-cyan   (Users)
      Card 2: bg-violet/10, icon text-violet (LayoutGrid)
      Card 3: bg-danger/10, icon text-danger (AlertTriangle)
      Card 4: bg-amber/10,  icon text-amber  (Activity)
    - Trend: text-xs flex items-center gap-0.5 (up = text-danger, down = text-emerald)
  Number: text-4xl font-bold font-tabular text-text-primary mt-3 (animated via useCountUp)
  Label: text-sm text-text-muted mt-1
```

### `ZoneCard.jsx`
```
bg-bg-card border border-border rounded-[12px] p-5 flex flex-col gap-4
(Add ring-1 ring-amber/30 when warning, ring-1 ring-danger/30 when danger)

Top row: flex items-center justify-between
  - Zone name: text-sm font-semibold text-text-primary + MapPin icon text-text-muted
  - Status badge (rounded-full text-xs px-2 py-0.5):
      safe:     bg-emerald/10 text-emerald
      moderate: bg-amber/10   text-amber
      warning:  bg-amber/10   text-amber
      danger:   bg-danger/10  text-danger

Center: flex items-center gap-5
  - SVG circular progress (80px viewBox, stroke-width=6):
      Track: stroke #1E2D45
      Arc:   stroke = status color, stroke-dasharray calculated from density
      Smooth transition: CSS transition on stroke-dasharray/stroke-dashoffset
      Center text: density% text-lg font-bold font-tabular (colored by status)
  - Info column:
      "87 / 120" text-2xl font-bold font-tabular text-text-primary
      "people / capacity" text-xs text-text-muted
      Trend badge: "↑ Rising" / "→ Stable" / "↓ Falling" text-xs mt-1

Sparkline (Recharts, height=40, no axes, no borders):
  - "Last 30 min" text-xs text-text-muted mb-1
  - Line color matches status
  - "Peak in ~15 min →" text-xs text-cyan mt-1 (only when rising)
```

### `ZoneHeatmap.jsx`
```
bg-bg-card border border-border rounded-[12px] p-5

Header: flex items-center justify-between mb-4
  - "Campus Overview" uppercase tracking-widest text-xs font-semibold text-text-secondary
  - LIVE badge: flex items-center gap-1.5 text-xs text-emerald
      <span class="live-dot scale-75" /> "LIVE"

SVG (viewBox="0 0 400 300", w-full):
  Outer boundary: rect x=10 y=10 w=380 h=280, fill=none stroke=#1E2D45 rx=8
  Campus paths/roads: thin lines stroke=#1E2D45

  4 Zone rectangles with dynamic fill per density:
    safe:     fill=#10B981/15 stroke=#10B981/40
    moderate: fill=#F59E0B/15 stroke=#F59E0B/40
    warning:  fill=#F59E0B/25 stroke=#F59E0B/70 + pulse ring <circle> animation
    danger:   fill=#EF4444/30 stroke=#EF4444/90 + pulse ring

  Zone positions:
    Canteen:    x=80  y=100 w=100 h=70
    Gate A:     x=160 y=220 w=80  h=45
    Auditorium: x=260 y=40  w=100 h=75
    Library:    x=270 y=150 w=90  h=70

  Zone labels: <text fontSize=10 fill=#94A3B8>
  Count labels: <text fontSize=9 fill=#F1F5F9 fontWeight=600>
  Hover: show tooltip div positioned via state (zone name, count, density%, prediction)

Legend (mt-3 flex items-center justify-center gap-4):
  Each: small 10px colored square + text-xs text-text-muted
  Low (emerald) | Moderate (amber) | High (amber) | Critical (danger)
```

### `LiveFeed.jsx`
```
Header: flex items-center justify-between mb-4
  - "Live Camera Feeds" text-sm font-semibold text-text-secondary uppercase tracking-widest
  - "YOLOv8 Active" badge: bg-cyan/10 text-cyan text-xs px-2 py-0.5 rounded

Camera grid: grid grid-cols-2 gap-3

Each tile (relative bg-[#050810] rounded-lg overflow-hidden aspect-video):
  - <canvas className="w-full h-full" /> — fill with draw loop below
  - Top-left: "CAM-01 | Canteen" font-mono-data text-xs text-white bg-black/60 px-2 py-1 rounded-br-lg
  - Top-right: "{fps} FPS" font-mono-data text-xs text-cyan bg-black/60 px-2 py-1 rounded-bl-lg
  - Bottom-left: "👤 {count}" font-mono-data text-sm text-white bg-black/60 px-2 py-1 rounded-tr-lg
  - Recording dot: absolute top-2 right-2 w-2 h-2 rounded-full bg-danger (CSS pulse)

Canvas draw loop (useEffect + requestAnimationFrame):
  - Fill: #050810 each frame
  - Render N "people" as small rects (~20x35px) at semi-random but stable positions
  - Nudge positions ±1px per frame for micro-movement
  - Bounding boxes: 1px stroke #10B981 (or #00FF41 for classic YOLO look)
  - Confidence label above each box: "0.94" in 8px monospace green
  - Person count driven by zone's live count (scale to fit canvas)
```

### `PredictionChart.jsx`
```
bg-bg-card border border-border rounded-[12px] p-5

Header: flex items-center justify-between mb-4
  - "Crowd Prediction" uppercase tracking-widest text-xs text-text-secondary
  - Zone tab pills (flex gap-2):
      Active:   bg-cyan text-bg-base text-xs px-3 py-1 rounded-full font-semibold
      Inactive: bg-bg-elevated text-text-secondary text-xs px-3 py-1 rounded-full hover:text-text-primary

Recharts ComposedChart (height=260):
  - XAxis: hide line/ticks, fill=#475569 fontSize=11
  - YAxis: hide line/ticks, fill=#475569 fontSize=11
  - CartesianGrid: hide (strokeOpacity=0)
  - History Area: fill=#7C3AED fillOpacity=0.15 stroke=#7C3AED strokeWidth=2
  - Prediction Line: stroke=#00D4FF strokeWidth=2 strokeDasharray="5 3"
  - Confidence band: Area fill=#00D4FF fillOpacity=0.05
  - "NOW" ReferenceLine: stroke=#1E2D45 strokeDasharray="3 3"
  - WARNING line: stroke=#F59E0B strokeDasharray="4 2" strokeOpacity=0.5
  - CAPACITY line: stroke=#EF4444 strokeDasharray="4 2" strokeOpacity=0.5
  - Custom Tooltip: bg-bg-elevated border border-border rounded-lg px-3 py-2 text-xs
      Shows: time, count, "Actual" / "Predicted" label, confidence %

Below chart — AI recommendation (when peak predicted):
  bg-cyan/5 border border-cyan/20 rounded-lg p-3 flex items-start gap-2 mt-4
  Sparkles icon text-cyan + recommendation text text-sm text-text-primary
```

### `AlertBanner.jsx`
```
Rendered at top of main content area when alerts exist.
Outer: alert-slide-down mb-6

Warning: backdrop-blur-md bg-amber/10 border-l-4 border-amber rounded-r-lg
Danger:  backdrop-blur-md bg-danger/10 border-l-4 border-danger rounded-r-lg

Inner (flex items-start justify-between p-4):
  Left (flex items-start gap-3):
    - AlertTriangle icon (20px): text-amber or text-danger
    - Text column:
        Severity label: "⚠ WARNING" or "🚨 CRITICAL" text-xs font-bold uppercase
        Message: text-sm font-medium text-text-primary mt-0.5
        Action:  text-xs text-text-secondary mt-1 "→ Redirect students to Block B cafeteria"
  Right (flex items-center gap-3):
    - Countdown: "Auto-dismiss in 27s" text-xs text-text-muted font-mono-data
    - Acknowledge button: border border-current text-current text-xs px-3 py-1 rounded-full hover:bg-current/10
```

---

## PAGES / VIEWS

### 1. Dashboard (default)
```jsx
<AlertBanner />   {/* conditional */}
<StatsRow />      {/* mt-6 */}

<div className="grid grid-cols-5 gap-4 mt-4">
  <div className="col-span-3"><ZoneHeatmap /></div>
  <div className="col-span-2">
    {/* Active Alerts panel */}
    <div className="bg-bg-card border border-border rounded-[12px] p-5 h-full">
      Header: "Active Alerts" + count badge (bg-danger/10 text-danger rounded-full px-2 text-xs)
      If alerts: list each with severity dot, zone, message, time
      If no alerts: CheckCircle icon in emerald centered + "All Clear" text
    </div>
  </div>
</div>

<div className="mt-4"><PredictionChart /></div>

<div className="grid grid-cols-4 gap-4 mt-4">
  {zones.map(z => <ZoneCard zone={z} />)}
</div>
```

### 2. Live Monitor
```jsx
<LiveFeed />   {/* full width, large */}

<div className="grid grid-cols-4 gap-4 mt-4">
  {zones.map(z => (
    <div className="bg-bg-card border border-border rounded-[12px] p-5">
      Zone name + live count (large animated number)
      Progress bar: h-2 rounded-full bg-bg-elevated overflow-hidden
        Fill: transition-all duration-700 rounded-full (colored by status, width = density%)
      "{XX}% capacity" text-xs text-text-muted mt-2
    </div>
  ))}
</div>
```

### 3. Predictions
```jsx
{/* T+15, T+30, T+60 summary cards */}
<div className="grid grid-cols-3 gap-4 mb-4">
  Each card (bg-bg-card border border-border rounded-[12px] p-5):
    "T+15 min" text-xs uppercase text-text-muted
    Predicted count: text-4xl font-bold font-tabular (colored by predicted status)
    Status pill
    "↑ 34% above current" text-xs text-text-muted mt-1
</div>

<PredictionChart />  {/* taller, height=320 */}

{/* AI Recommendation card */}
<div className="bg-violet/5 border border-violet/20 rounded-[12px] p-5 mt-4">
  Header: Cpu icon text-violet + "AI Recommendation" text-sm font-semibold text-violet
  Recommendation paragraph text-sm text-text-primary mt-2
  Confidence: "Model confidence: 91%" text-xs text-text-muted mt-2
</div>
```

### 4. Alerts
```jsx
{/* Alert history table */}
<div className="bg-bg-card border border-border rounded-[12px] p-5">
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b border-border text-xs text-text-muted uppercase tracking-widest">
        <th>Time</th><th>Zone</th><th>Severity</th><th>Message</th><th>Status</th>
      </tr>
    </thead>
    <tbody>
      {alertHistory.map(a => (
        <tr className="border-b border-border/50 py-3">
          Severity: colored pill (bg-warning/10 text-warning or bg-danger/10 text-danger)
          Status: "Active" text-danger or "Resolved" text-emerald
        </tr>
      ))}
    </tbody>
  </table>
</div>

{/* Threshold config — visual only */}
<div className="bg-bg-card border border-border rounded-[12px] p-5 mt-4">
  Header: "Alert Thresholds" + "Preview Only" badge bg-bg-elevated text-text-muted text-xs
  For each zone:
    Zone name text-sm font-medium text-text-primary mb-2
    Two labeled range inputs (Warning %, Danger %) styled with accent-color: #00D4FF
    Show current values as text-xs text-text-muted
</div>
```

---

## HOOKS

### `hooks/useCountUp.js`
```js
import { useState, useEffect, useRef } from 'react'

export function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(target)
  const prev = useRef(target)

  useEffect(() => {
    const start = prev.current
    const diff = target - start
    const startTime = performance.now()

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setValue(Math.round(start + diff * eased))
      if (progress < 1) requestAnimationFrame(tick)
      else prev.current = target
    }

    requestAnimationFrame(tick)
  }, [target, duration])

  return value
}
```

### `hooks/useWebSocket.js`
```js
// Connect to ws://localhost:8000/ws/live
// On message: parse JSON, call onUpdate(data)
// On error/close: set isConnected=false, attempt reconnect after 3s
// Return: { isConnected, lastMessage }
// If connection fails entirely, trigger fallback mock data generation in parent
```

---

## LIVE DATA SIMULATION

In `App.jsx`:
1. WebSocket to `ws://localhost:8000/ws/live` — updates every 3 seconds
2. Fallback polling `GET /api/zones` every 5 seconds if WS fails
3. **Offline fallback** — if backend unreachable, generate mock data locally with `Math.sin()` loop so the UI always looks live during presentations
4. Use `useCountUp` for all count displays — never snap, always animate
5. On each WS tick, append new data point to chart history; slice to last 48 points

---

## DEMO FLOW (scripted sequence)

When "Demo Mode" is ON in the sidebar, run this timed sequence automatically:

```
T=0s   — Dashboard loads, canteen at 82 people (moderate), no alerts
T=30s  — Canteen starts rising: 82 → 87 → 93
T=60s  — Canteen at 101, library creeps up to 55
T=90s  — Prediction chart updates: "Peak of 117 in ~15 min"
T=120s — AlertBanner fires: "⚠ Canteen approaching capacity — peak in 13 minutes"
         Alert count badge increments to 1
T=150s — Canteen hits 108, zone card border glows amber (ring-amber/30)
T=180s — Recommendation card appears: "Redirect to Block B cafeteria"
T=210s — Canteen hits 117 (peak), momentary danger state
T=240s — Canteen starts declining: 117 → 109 → 98
T=300s — Alert auto-resolves, banner slides up and disappears, zone returns to moderate
```

---

## DEPENDENCIES

### `package.json`
```json
{
  "dependencies": {
    "react": "^18",
    "react-dom": "^18",
    "recharts": "^2.10",
    "lucide-react": "^0.263",
    "axios": "^1.6",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/vite": "^4.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4",
    "vite": "^5"
  }
}
```

### `requirements.txt`
```
fastapi
uvicorn[standard]
websockets
ultralytics
opencv-python-headless
numpy
python-multipart
```

---

## STARTUP (README)

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## CRITICAL NOTES FOR CURSOR

1. **Tailwind v4 setup** — Use `@import "tailwindcss"` and `@theme {}` in `index.css`. No `tailwind.config.js`. No `@tailwind base/components/utilities` directives. Use the `@tailwindcss/vite` plugin in `vite.config.js` as shown.
2. **Opacity syntax** — In v4, use `bg-cyan/10`, `text-danger/80` (slash notation). Never `bg-opacity-*`.
3. **Organic mock data** — Use `Math.sin()` + noise, never hardcoded static numbers. Data must feel live.
4. **The canteen zone is the demo hero** — keep it visually first/prominent in every view.
5. **Animate all numbers** — use `useCountUp` hook everywhere a count changes. Zero snapping.
6. **1440px dashboard** — no mobile responsive needed. Optimize for wide desktop only.
7. **No lorem ipsum** — all text is realistic VESIT campus content.
8. **Error boundaries** — wrap each major component so one crash doesn't kill the app.
9. **YOLOv8 graceful fallback** — if `ultralytics` not installed, silently use mock detection. Never crash.
10. **Offline resilience** — if backend is down, the frontend generates its own mock data. The UI must always look live during a presentation.