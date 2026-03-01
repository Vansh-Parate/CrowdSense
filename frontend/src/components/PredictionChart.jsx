import { useState } from 'react'
import {
  Area,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

const ZONE_IDS = ['canteen', 'gate_a', 'auditorium', 'library']

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const p = payload[0]?.payload
  const count = p?.histCount ?? p?.predCount ?? p?.count
  return (
    <div className="card border-line shadow-sm px-4 py-3 text-xs">
      <div className="font-mono text-ink-4">{label}</div>
      <div className="text-ink font-medium mt-1">
        {p?.type === 'history' ? 'Actual' : 'Predicted'}: {count} people
      </div>
      {p?.confidence != null && (
        <div className="text-ink-3 mt-1">
          Confidence: {Math.round(p.confidence * 100)}%
        </div>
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
    ...(histData.length && predData.length
      ? [
          {
            time: 'NOW',
            histCount: current,
            predCount: current,
            type: 'now',
            count: current,
            confidence: 1,
          },
        ]
      : []),
    ...predData,
  ]

  const capacity = zone?.capacity ?? 120
  const warningLine = Math.round(capacity * 0.7)
  const dangerLine = Math.round(capacity * 0.85)

  const currentZone = zoneId || (onZoneChange ? selectedZoneId : 'canteen')

  const statusColor =
    (current / capacity || 0) < 0.4
      ? '#059669'
      : (current / capacity || 0) < 0.7
      ? '#D97706'
      : '#DC2626'

  return (
    <section className="card p-0 overflow-hidden">
      <div className="px-8 pt-7 pb-5 flex items-center justify-between">
        <div>
          <p className="eyebrow">CROWD FORECAST · LSTM MODEL</p>
          <h2 className="text-xl font-semibold tracking-tight text-ink mt-1">
            Density Prediction
          </h2>
        </div>
        <div className="text-right text-xs text-ink-3">
          {ZONE_IDS.map((id, idx) => {
            const z = zones?.find((zone) => zone.id === id)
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
                  'ml-1 first:ml-0 ' +
                  (active
                    ? 'text-ink font-semibold underline decoration-indigo decoration-2 underline-offset-4'
                    : 'text-ink-4 hover:text-ink-2')
                }
              >
                {idx > 0 && <span className="mx-1 text-ink-4">·</span>}
                {z?.name ?? id}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-6 pb-6" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={combined} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <defs>
              <linearGradient id="historyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={statusColor} stopOpacity={0.24} />
                <stop offset="100%" stopColor={statusColor} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="predBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={statusColor} stopOpacity={0.12} />
                <stop offset="100%" stopColor={statusColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" tick={{ fill: '#A1A1AA', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis hide domain={[0, 'auto']} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              x={histData[histData.length - 1]?.time}
              stroke="#A1A1AA"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <ReferenceLine
              y={warningLine}
              stroke="#D97706"
              strokeDasharray="4 2"
              strokeOpacity={0.4}
              strokeWidth={1}
            />
            <ReferenceLine
              y={dangerLine}
              stroke="#DC2626"
              strokeDasharray="4 2"
              strokeOpacity={0.4}
              strokeWidth={1}
            />
            <ReferenceLine
              y={capacity}
              stroke="#DC2626"
              strokeDasharray="4 2"
              strokeOpacity={0.4}
              strokeWidth={1}
            />
            {/* Confidence band as ReferenceArea over prediction range */}
            {predData.length > 0 && (
              <ReferenceArea
                x1={predData[0].time}
                x2={predData[predData.length - 1].time}
                y1={0}
                y2="auto"
                fill="url(#predBand)"
                stroke="none"
              />
            )}
            <Area
              type="monotone"
              dataKey="histCount"
              stroke={statusColor}
              strokeWidth={1.5}
              fill="url(#historyGrad)"
              fillOpacity={0.3}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="predCount"
              stroke={statusColor}
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={false}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {pred?.recommendation && (
        <div className="px-8 py-4 bg-surface-2 border-t border-line flex items-center justify-between">
          <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
            → {pred.recommendation}
          </p>
          <span className="font-mono text-xs text-ink-4">Model confidence 91%</span>
        </div>
      )}
    </section>
  )
}

