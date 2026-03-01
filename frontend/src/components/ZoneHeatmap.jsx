import { useState } from 'react'

const ZONE_LAYOUT = [
  { id: 'canteen', name: 'Main Canteen', x: 80, y: 100, w: 100, h: 70 },
  { id: 'gate_a', name: 'Gate A Entrance', x: 160, y: 220, w: 80, h: 45 },
  { id: 'auditorium', name: 'Auditorium Lobby', x: 260, y: 40, w: 100, h: 75 },
  { id: 'library', name: 'Library Block', x: 270, y: 150, w: 90, h: 70 },
]

function zoneFill(zone, zonesMap) {
  const z = zonesMap[zone.id]
  const status = z?.status ?? 'safe'
  const density = z?.density ?? 0
  switch (status) {
    case 'safe':
      return { fill: '#10B981', fillOpacity: 0.15, stroke: '#10B981', strokeOpacity: 0.4 }
    case 'moderate':
      return { fill: '#F59E0B', fillOpacity: 0.15, stroke: '#F59E0B', strokeOpacity: 0.4 }
    case 'warning':
      return { fill: '#F59E0B', fillOpacity: 0.25, stroke: '#F59E0B', strokeOpacity: 0.7 }
    case 'danger':
      return { fill: '#EF4444', fillOpacity: 0.3, stroke: '#EF4444', strokeOpacity: 0.9 }
    default:
      return { fill: '#10B981', fillOpacity: 0.15, stroke: '#10B981', strokeOpacity: 0.4 }
  }
}

export function ZoneHeatmap({ zones, predictions }) {
  const [hovered, setHovered] = useState(null)
  const zonesMap = Object.fromEntries((zones || []).map((z) => [z.id, z]))
  const predMap = Object.fromEntries((predictions || []).map((p) => [p.zone_id, p]))

  return (
    <div className="bg-bg-card border border-border rounded-[12px] p-5">
      <div className="flex items-center justify-between mb-4">
        <header className="text-xs font-semibold text-text-secondary uppercase tracking-widest">
          Campus Overview
        </header>
        <div className="flex items-center gap-1.5 text-xs text-emerald">
          <span className="live-dot scale-75" />
          LIVE
        </div>
      </div>

      <div className="relative w-full">
        <svg viewBox="0 0 400 300" className="w-full" preserveAspectRatio="xMidYMid meet">
          <rect
            x={10}
            y={10}
            width={380}
            height={280}
            fill="none"
            stroke="#1E2D45"
            rx={8}
          />
          {/* Campus paths */}
          <line x1={10} y1={180} x2={390} y2={180} stroke="#1E2D45" strokeWidth={1} />
          <line x1={200} y1={10} x2={200} y2={290} stroke="#1E2D45" strokeWidth={1} />
          <line x1={10} y1={100} x2={150} y2={100} stroke="#1E2D45" strokeWidth={1} />
          <line x1={250} y1={40} x2={390} y2={40} stroke="#1E2D45" strokeWidth={1} />

          {ZONE_LAYOUT.map((zone) => {
            const z = zonesMap[zone.id]
            const pred = predMap[zone.id]
            const style = zoneFill(zone, zonesMap)
            const isWarning = z?.status === 'warning' || z?.status === 'danger'
            const count = z?.count ?? 0
            const density = z?.density ?? 0
            const peak = pred?.peak_count ?? count

            return (
              <g
                key={zone.id}
                onMouseEnter={() => setHovered(zone)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  fill={style.fill}
                  fillOpacity={style.fillOpacity}
                  stroke={style.stroke}
                  strokeOpacity={style.strokeOpacity}
                  strokeWidth={2}
                  rx={4}
                />
                {isWarning && (
                  <circle
                    cx={zone.x + zone.w / 2}
                    cy={zone.y + zone.h / 2}
                    r={8}
                    fill="none"
                    stroke={style.stroke}
                    strokeOpacity={0.6}
                    className="animate-pulse"
                  />
                )}
                <text
                  x={zone.x + zone.w / 2}
                  y={zone.y + zone.h / 2 - 6}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#94A3B8"
                >
                  {zone.name}
                </text>
                <text
                  x={zone.x + zone.w / 2}
                  y={zone.y + zone.h / 2 + 8}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight={600}
                  fill="#F1F5F9"
                >
                  {count}
                </text>
              </g>
            )
          })}
        </svg>

        {hovered && (
          <div
            className="absolute bg-bg-elevated border border-border rounded-lg px-3 py-2 text-xs shadow-lg z-10"
            style={{
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
          >
            <div className="font-semibold text-text-primary">{hovered.name}</div>
            <div className="text-text-secondary mt-1">
              Count: {zonesMap[hovered.id]?.count ?? 0} | Density:{' '}
              {Math.round((zonesMap[hovered.id]?.density ?? 0) * 100)}%
            </div>
            {predMap[hovered.id] && (
              <div className="text-cyan mt-1">
                Peak: {predMap[hovered.id].peak_count} in {predMap[hovered.id].peak_time}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-emerald/60" />
          <span className="text-xs text-text-muted">Low</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-amber/60" />
          <span className="text-xs text-text-muted">Moderate</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-amber/80" />
          <span className="text-xs text-text-muted">High</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-danger/80" />
          <span className="text-xs text-text-muted">Critical</span>
        </div>
      </div>
    </div>
  )
}
