import { useCountUp } from '../hooks/useCountUp'

function statusColor(zone) {
  const d = zone.density ?? 0
  if (d < 0.4) return 'var(--color-safe)'
  if (d < 0.7) return 'var(--color-warn)'
  return 'var(--color-alert)'
}

export function ZoneGrid({ zones, history, predictions }) {
  if (!zones || zones.length === 0) return null
  const canteen = zones.find((z) => z.id === 'canteen') || zones[0]
  const others = zones.filter((z) => z.id !== canteen.id)
  const canteenHistory = history?.find((h) => h.zone_id === canteen.id)?.data ?? []
  const modelStats = predictions?.find((p) => p.zone_id === canteen.id)

  return (
    <section className="grid grid-cols-[2fr_1fr_1fr] grid-rows-2 gap-6">
      {/* Canteen feature card */}
      <CanteenCard zone={canteen} history={canteenHistory} />

      {others.slice(0, 2).map((z) => (
        <SmallZoneCard key={z.id} zone={z} />
      ))}

      {others[2] && <SmallZoneCard zone={others[2]} />}

      <ModelSummaryCard stats={modelStats} />
    </section>
  )
}

function CanteenCard({ zone, history }) {
  const densityPct = Math.round((zone.density ?? 0) * 100)
  const color = statusColor(zone)
  const historyData = history ?? []

  return (
    <div className="card p-8 row-span-2 flex flex-col">
      <div>
        <p className="eyebrow">MAIN CANTEEN · ZONE 01</p>
        <div className="mt-3">
          <span className="display-num-lg" style={{ color }}>
            {densityPct}%
          </span>
        </div>
        <p className="text-sm text-ink-3 mt-2">
          density · {zone.count} of {zone.capacity} people
        </p>
      </div>
      <div className="flex-1 mt-8">
        <svg width="100%" height="140" viewBox="0 0 260 140">
          <defs>
            <linearGradient id="canteenArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.24" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="260" height="140" fill="transparent" />
          {historyData.length > 1 && (
            <>
              <path
                d={buildAreaPath(historyData, 260, 140)}
                fill="url(#canteenArea)"
              />
              <path
                d={buildLinePath(historyData, 260, 140)}
                fill="none"
                stroke={color}
                strokeWidth="2"
                style={{ strokeDasharray: 1000, animation: 'draw-line 1.4s ease-out forwards' }}
              />
            </>
          )}
        </svg>
      </div>
      <div className="mt-6 pt-6 border-t border-line flex items-center justify-between">
        <span
          className={`pill ${
            zone.status === 'safe' ? 'pill-safe' : zone.status === 'warning' || zone.status === 'danger' ? 'pill-warn' : 'pill-muted'
          }`}
        >
          {zone.status === 'safe'
            ? 'Low density'
            : zone.status === 'moderate'
            ? 'Comfortable'
            : 'Peak approaching'}
        </span>
        <span className="text-xs text-ink-3">
          {zone.trend === 'rising'
            ? 'Peak predicted in 15 min'
            : zone.trend === 'falling'
            ? 'Past peak, easing off'
            : 'Stable vs last 10 min'}
        </span>
      </div>
    </div>
  )
}

function SmallZoneCard({ zone }) {
  const pct = Math.round((zone.density ?? 0) * 100)
  const animated = useCountUp(zone.count ?? 0)
  const color = statusColor(zone)

  return (
    <div className="card p-6">
      <p className="eyebrow">{zone.name.toUpperCase()}</p>
      <p className="display-num mt-3" style={{ fontSize: '2.5rem', color }}>
        {pct}%
      </p>
      <p className="text-xs text-ink-4 mt-1 font-tabular">
        {animated} / {zone.capacity} people
      </p>
      <div className="h-1.5 bg-surface-3 rounded-full mt-4 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="pill pill-muted mt-3 inline-flex">
        {zone.trend === 'rising'
          ? '↑ Rising'
          : zone.trend === 'falling'
          ? '↓ Falling'
          : '→ Stable'}
      </span>
    </div>
  )
}

function ModelSummaryCard({ stats }) {
  const confidence = 91

  return (
    <div className="card p-6 row-span-1 bg-indigo-soft border border-indigo-mid self-stretch">
      <p className="eyebrow text-indigo">MODEL CONFIDENCE</p>
      <p className="display-num mt-3" style={{ fontSize: '3rem', color: 'var(--color-indigo)' }}>
        {confidence}%
      </p>
      <p className="text-sm text-ink-3 mt-1">LSTM predictions active</p>
      <div className="mt-4 h-0.5 bg-surface-2 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${confidence}%`, background: 'var(--color-indigo)' }}
        />
      </div>
    </div>
  )
}

function buildAreaPath(points, width, height) {
  const n = points.length
  if (!n) return ''
  const max = Math.max(...points.map((p) => p.count || 0), 1)
  const step = width / Math.max(n - 1, 1)
  let d = ''
  points.forEach((p, i) => {
    const x = i * step
    const y = height - (p.count / max) * (height - 12)
    d += `${i === 0 ? 'M' : 'L'} ${x} ${y} `
  })
  d += `L ${width} ${height} L 0 ${height} Z`
  return d
}

function buildLinePath(points, width, height) {
  const n = points.length
  if (!n) return ''
  const max = Math.max(...points.map((p) => p.count || 0), 1)
  const step = width / Math.max(n - 1, 1)
  let d = ''
  points.forEach((p, i) => {
    const x = i * step
    const y = height - (p.count / max) * (height - 12)
    d += `${i === 0 ? 'M' : 'L'} ${x} ${y} `
  })
  return d
}

