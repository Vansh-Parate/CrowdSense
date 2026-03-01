import { useMemo } from 'react'
import { useCountUp } from '../hooks/useCountUp'

function getStatusColor(density) {
  if (density < 0.4) return '#059669'
  if (density < 0.7) return '#D97706'
  return '#DC2626'
}

export function HeroBanner({ stats, zones, history }) {
  const totalPeople = stats?.total_people ?? 0
  const animatedTotal = useCountUp(totalPeople)

  const avgDensity = stats?.avg_density ?? 0
  const canteen = zones.find((z) => z.id === 'canteen') || zones[0]
  const activeAlerts = stats?.alerts_active ?? 0

  const canteenHistory = useMemo(
    () => history?.find((h) => h.zone_id === 'canteen')?.data ?? [],
    [history],
  )

  const densityPercent = Math.round((canteen?.density ?? 0) * 100)
  const alertColor =
    activeAlerts > 0 || (canteen && canteen.status === 'danger')
      ? 'var(--color-alert)'
      : activeAlerts > 0 || (canteen && canteen.status === 'warning')
      ? 'var(--color-warn)'
      : 'var(--color-safe)'

  return (
    <section className="card p-8 grid grid-cols-[1.2fr_1fr_1fr_auto] gap-0 overflow-hidden">
      {/* Metric 1 — People on Campus */}
      <div className="pr-8">
        <p className="eyebrow">CAMPUS OCCUPANCY</p>
        <div className="display-num mt-2">{animatedTotal}</div>
        <p className="text-sm text-ink-3 mt-1">people detected now</p>
        <div className="mt-4 h-16">
          {/* Tiny sparkline-style SVG */}
          <svg width="100%" height="64" viewBox="0 0 160 64">
            <defs>
              <linearGradient id="heroSpark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="160" height="64" fill="transparent" />
            {canteenHistory.length > 1 && (
              <>
                <path
                  d={buildAreaPath(canteenHistory, 160, 64)}
                  fill="url(#heroSpark)"
                  stroke="none"
                />
                <path
                  d={buildLinePath(canteenHistory, 160, 64)}
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="1.5"
                  style={{ strokeDasharray: 1000, animation: 'draw-line 1.2s ease-out forwards' }}
                />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Metric 2 — Average Density */}
      <div className="border-l border-line px-8 flex flex-col justify-between">
        <div>
          <p className="eyebrow">AVG DENSITY</p>
          <div className="mt-4 flex items-center gap-5">
            <DensityDonut value={avgDensity} />
            <div>
              <p className="text-xs text-ink-4">Across zones</p>
              <p className="text-sm text-ink-3 mt-1">
                {zones.length || 0} monitored areas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Metric 3 — Active Alerts */}
      <div className="border-l border-line px-8 flex flex-col justify-between">
        <div>
          <p className="eyebrow">ACTIVE ALERTS</p>
          <div
            className="display-num mt-2"
            style={{ color: activeAlerts > 0 ? 'var(--color-alert)' : 'var(--color-ink)' }}
          >
            {activeAlerts}
          </div>
          <p className="text-sm text-ink-3 mt-1">
            {activeAlerts > 0 ? 'Attention required' : 'All zones clear'}
          </p>
        </div>
        {canteen && (
          <div className="mt-4 text-xs text-ink-3">
            {canteen.status === 'safe' && 'Canteen well below capacity.'}
            {canteen.status === 'moderate' && 'Canteen is warming up before lunch peak.'}
            {canteen.status === 'warning' &&
              'Canteen trending towards peak. Consider redirecting traffic soon.'}
            {canteen.status === 'danger' &&
              'Canteen at critical density. Immediate redirect recommended.'}
          </div>
        )}
      </div>

      {/* Right Column — crowd illustration */}
      <div className="border-l border-line pl-8 flex items-center justify-center">
        <svg width="180" height="140" viewBox="0 0 180 140">
          <rect
            x="0"
            y="0"
            width="180"
            height="140"
            rx="18"
            fill="#F5F4F1"
          />
          {buildCrowdBlobs(densityPercent, alertColor)}
        </svg>
      </div>
    </section>
  )
}

function DensityDonut({ value }) {
  const pct = Math.round((value ?? 0) * 100)
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - pct / 100)
  const stroke = getStatusColor(value ?? 0)

  return (
    <svg width="80" height="80" viewBox="0 0 80 80">
      <circle
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        stroke="#E8E6E1"
        strokeWidth="6"
      />
      <circle
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        stroke={stroke}
        strokeWidth="6"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 40 40)"
      />
      <text
        x="40"
        y="40"
        textAnchor="middle"
        dy="0.35em"
        fontSize="18"
        fontWeight="700"
        fill="#18181B"
      >
        {pct}%
      </text>
    </svg>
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
    const y = height - (p.count / max) * (height - 8)
    d += `${i === 0 ? 'M' : 'L'} ${x} ${y} `
  })
  // close to bottom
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
    const y = height - (p.count / max) * (height - 8)
    d += `${i === 0 ? 'M' : 'L'} ${x} ${y} `
  })
  return d
}

function buildCrowdBlobs(density, color) {
  const base = 8
  const extra = Math.round((density / 100) * 12)
  const total = base + extra
  const blobs = []
  const cols = 5
  const rows = Math.ceil(total / cols)
  let idx = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols && idx < total; c++, idx++) {
      const x = 24 + c * 26 + (r % 2 === 0 ? 0 : 4)
      const y = 30 + r * 24
      const opacity = 0.35 + (idx / total) * 0.4
      blobs.push(
        <g key={`${r}-${c}`} opacity={opacity}>
          <circle cx={x + 6} cy={y - 4} r={5.5} fill={color} />
          <rect
            x={x}
            y={y}
            width={12}
            height={16}
            rx={5}
            fill={color}
          />
        </g>,
      )
    }
  }
  return blobs
}

