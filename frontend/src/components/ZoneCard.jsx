import { MapPin } from 'lucide-react'
import { useMemo } from 'react'

function statusColors(status) {
  switch (status) {
    case 'safe':
      return { bg: 'bg-emerald/10', text: 'text-emerald' }
    case 'moderate':
      return { bg: 'bg-amber/10', text: 'text-amber' }
    case 'warning':
      return { bg: 'bg-amber/10', text: 'text-amber' }
    case 'danger':
      return { bg: 'bg-danger/10', text: 'text-danger' }
    default:
      return { bg: 'bg-bg-elevated', text: 'text-text-secondary' }
  }
}

export function ZoneCard({ zone, history }) {
  const { id, name, count, capacity, density, status, trend } = zone
  const colors = statusColors(status)

  const percent = Math.round((density ?? 0) * 100)

  const sparklineData = history?.data ?? []

  const ringClass =
    status === 'warning'
      ? 'ring-1 ring-amber/30'
      : status === 'danger'
      ? 'ring-1 ring-danger/30'
      : ''

  const circumference = 2 * Math.PI * 34
  const dash = useMemo(
    () => `${(circumference * percent) / 100} ${circumference}`,
    [circumference, percent],
  )

  const trendLabel =
    trend === 'rising' ? '↑ Rising' : trend === 'falling' ? '↓ Falling' : '→ Stable'

  return (
    <div className={`bg-bg-card border border-border rounded-[12px] p-5 flex flex-col gap-4 ${ringClass}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-text-muted" />
          <span className="text-sm font-semibold text-text-primary">{name}</span>
        </div>
        <span
          className={[
            'rounded-full text-xs px-2 py-0.5',
            colors.bg,
            colors.text,
          ].join(' ')}
        >
          {status.toUpperCase()}
        </span>
      </div>

      <div className="flex items-center gap-5">
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke="#1E2D45"
            strokeWidth="6"
          />
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            strokeLinecap="round"
            strokeWidth="6"
            strokeDasharray={dash}
            strokeDashoffset="0"
            transform="rotate(-90 40 40)"
            className="transition-all duration-300"
            stroke={
              status === 'safe'
                ? '#10B981'
                : status === 'moderate' || status === 'warning'
                ? '#F59E0B'
                : '#EF4444'
            }
          />
          <text
            x="50%"
            y="50%"
            textAnchor="middle"
            dy="0.3em"
            className="font-tabular text-lg"
            fill={
              status === 'safe'
                ? '#10B981'
                : status === 'moderate' || status === 'warning'
                ? '#F59E0B'
                : '#EF4444'
            }
          >
            {percent}%
          </text>
        </svg>

        <div>
          <div className="text-2xl font-bold font-tabular text-text-primary">
            {count} / {capacity}
          </div>
          <div className="text-xs text-text-muted">people / capacity</div>
          <div className="text-xs mt-1 text-text-muted">{trendLabel}</div>
        </div>
      </div>

      <div>
        <div className="text-xs text-text-muted mb-1">Last 30 min</div>
        <div className="h-10 w-full bg-bg-elevated rounded-md overflow-hidden flex items-end gap-0.5 px-1 py-1">
          {sparklineData.map((point, idx) => {
            const max = Math.max(...sparklineData.map((d) => d.count || 0), 1)
            const height = (point.count / max) * 100
            const barColor =
              status === 'safe'
                ? 'bg-emerald/60'
                : status === 'moderate' || status === 'warning'
                ? 'bg-amber/70'
                : 'bg-danger/80'
            return (
              <div
                key={`${id}-${idx}`}
                className={`${barColor} rounded-t-sm`}
                style={{ width: '3px', height: `${height}%` }}
              />
            )
          })}
        </div>
        {trend === 'rising' && (
          <div className="text-xs text-cyan mt-1">Peak in ~15 min →</div>
        )}
      </div>
    </div>
  )
}

