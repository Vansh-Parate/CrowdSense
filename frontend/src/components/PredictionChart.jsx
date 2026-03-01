import { useState } from 'react'
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Sparkles } from 'lucide-react'

const ZONE_IDS = ['canteen', 'gate_a', 'auditorium', 'library']

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const p = payload[0]?.payload
  const count = p?.histCount ?? p?.predCount ?? p?.count
  return (
    <div className="bg-bg-elevated border border-border rounded-lg px-3 py-2 text-xs">
      <div className="text-text-muted">{label}</div>
      <div className="text-text-primary font-medium mt-1">
        {p?.type === 'history' ? 'Actual' : 'Predicted'}: {count}
      </div>
      {p?.confidence != null && (
        <div className="text-text-secondary mt-0.5">Confidence: {Math.round(p.confidence * 100)}%</div>
      )}
    </div>
  )
}

export function PredictionChart({
  zones,
  predictions,
  history,
  selectedZoneId,
  onZoneChange,
  height = 260,
}) {
  const [zoneId, setZoneId] = useState(selectedZoneId ?? 'canteen')
  const zone = zones?.find((z) => z.id === zoneId) ?? zones?.[0]
  const pred = predictions?.find((p) => p.zone_id === zoneId) ?? predictions?.[0]
  const hist = history?.find((h) => h.zone_id === zoneId) ?? history?.[0]

  const histData = (hist?.data ?? []).map((d) => ({
    time: d.time,
    histCount: d.count,
    predCount: null,
    type: 'history',
    count: d.count,
    confidence: 1,
  }))

  const current = pred?.current ?? zone?.count ?? 0
  const predData = (pred?.predictions ?? []).map((p) => ({
    time: `T+${p.minutes_ahead}`,
    histCount: null,
    predCount: p.count,
    type: 'prediction',
    count: p.count,
    confidence: p.confidence,
  }))

  const combined = [
    ...histData,
    ...(histData.length && predData.length ? [{ time: 'NOW', histCount: current, predCount: current, type: 'now', count: current }] : []),
    ...predData,
  ]

  const capacity = zone?.capacity ?? 120
  const warningLine = Math.round(capacity * 0.7)
  const dangerLine = Math.round(capacity * 0.85)

  const currentZone = zoneId || (onZoneChange ? selectedZoneId : 'canteen')

  return (
    <div className="bg-bg-card border border-border rounded-[12px] p-5">
      <div className="flex items-center justify-between mb-4">
        <header className="text-xs font-semibold text-text-secondary uppercase tracking-widest">
          Crowd Prediction
        </header>
        <div className="flex gap-2">
          {ZONE_IDS.map((id) => {
            const z = zones?.find((z) => z.id === id)
            const active = (currentZone || zoneId) === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setZoneId(id)
                  onZoneChange?.(id)
                }}
                className={
                  active
                    ? 'bg-cyan text-bg-base text-xs px-3 py-1 rounded-full font-semibold'
                    : 'bg-bg-elevated text-text-secondary text-xs px-3 py-1 rounded-full hover:text-text-primary'
                }
              >
                {z?.name?.split(' ')[0] ?? id}
              </button>
            )
          })}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={combined} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <defs>
            <linearGradient id="historyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00D4FF" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#00D4FF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="time"
            hide
            tick={{ fill: '#475569', fontSize: 11 }}
          />
          <YAxis hide domain={[0, 'auto']} tick={{ fill: '#475569', fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine x={histData[histData.length - 1]?.time} stroke="#1E2D45" strokeDasharray="3 3" />
          <ReferenceLine y={warningLine} stroke="#F59E0B" strokeDasharray="4 2" strokeOpacity={0.5} />
          <ReferenceLine y={dangerLine} stroke="#EF4444" strokeDasharray="4 2" strokeOpacity={0.5} />
          <ReferenceLine y={capacity} stroke="#EF4444" strokeDasharray="4 2" strokeOpacity={0.5} />
          <Area
            type="monotone"
            dataKey="histCount"
            stroke="#7C3AED"
            strokeWidth={2}
            fill="url(#historyGrad)"
            fillOpacity={0.15}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="predCount"
            stroke="#00D4FF"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
            connectNulls
          />
          <Area
            type="monotone"
            dataKey="predCount"
            stroke="none"
            fill="#00D4FF"
            fillOpacity={0.05}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>

      {pred?.recommendation && (
        <div className="bg-cyan/5 border border-cyan/20 rounded-lg p-3 flex items-start gap-2 mt-4">
          <Sparkles size={18} className="text-cyan shrink-0 mt-0.5" />
          <p className="text-sm text-text-primary">{pred.recommendation}</p>
        </div>
      )}
    </div>
  )
}
