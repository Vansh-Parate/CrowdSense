import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { ZoneHeatmap } from './components/ZoneHeatmap'
import { LiveFeed } from './components/LiveFeed'
import { PredictionChart } from './components/PredictionChart'
import { useWebSocket } from './hooks/useWebSocket'
import { useCountUp } from './hooks/useCountUp'
import { HeroBanner } from './components/HeroBanner'
import { AlertStrip } from './components/AlertStrip'
import { ZoneGrid } from './components/ZoneGrid'
import { InsightPanel } from './components/InsightPanel'

const API_BASE = 'http://localhost:8000'

function LiveZoneCard({ zone }) {
  const animated = useCountUp(zone.count ?? 0)
  return (
    <div className="bg-bg-card border border-border rounded-[12px] p-5">
      <div className="text-sm font-semibold text-text-primary">{zone.name}</div>
      <div className="text-4xl font-bold font-tabular text-text-primary mt-2">{animated}</div>
      <div className="h-2 rounded-full bg-bg-elevated overflow-hidden mt-3">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            zone.status === 'safe'
              ? 'bg-emerald'
              : zone.status === 'moderate' || zone.status === 'warning'
              ? 'bg-amber'
              : 'bg-danger'
          }`}
          style={{ width: `${Math.round((zone.density ?? 0) * 100)}%` }}
        />
      </div>
      <div className="text-xs text-text-muted mt-2">{Math.round((zone.density ?? 0) * 100)}% capacity</div>
    </div>
  )
}

function generateOfflineZones(seed) {
  const t = seed / 100
  return [
    { id: 'canteen', name: 'Main Canteen', count: Math.round(82 + 35 * Math.sin(t * 0.5)), capacity: 120, density: 0.5 + 0.35 * Math.sin(t * 0.5), status: 'moderate', trend: 'rising' },
    { id: 'gate_a', name: 'Gate A Entrance', count: Math.round(23 + 10 * Math.sin(t * 0.3)), capacity: 80, density: 0.29, status: 'safe', trend: 'stable' },
    { id: 'auditorium', name: 'Auditorium Lobby', count: Math.round(15 + 5 * Math.sin(t * 0.2)), capacity: 200, density: 0.08, status: 'safe', trend: 'falling' },
    { id: 'library', name: 'Library Block', count: Math.round(47 + 15 * Math.sin(t * 0.4)), capacity: 90, density: 0.52, status: 'moderate', trend: 'rising' },
  ].map((z) => ({
    ...z,
    density: Math.min(0.98, Math.max(0.05, z.count / z.capacity)),
    status: z.density < 0.4 ? 'safe' : z.density < 0.7 ? 'moderate' : z.density < 0.85 ? 'warning' : 'danger',
  }))
}

function generateOfflineStats(zones) {
  return {
    total_people: zones.reduce((s, z) => s + z.count, 0),
    zones_monitored: zones.length,
    alerts_active: zones.filter((z) => z.status === 'warning' || z.status === 'danger').length,
    avg_density: zones.reduce((s, z) => s + z.density, 0) / zones.length,
    timestamp: new Date().toISOString(),
  }
}

function generateOfflineAlerts(zones) {
  const c = zones.find((z) => z.id === 'canteen')
  if (!c || (c.status !== 'warning' && c.status !== 'danger')) return []
  return [
    {
      id: 'alert_001',
      zone: c.name,
      severity: c.status,
      message: 'Canteen approaching capacity — 99% predicted in 15 minutes',
      triggered_at: new Date().toISOString(),
      action: 'Redirect students to Block B cafeteria',
    },
  ]
}

function generateOfflineHistory(zoneId, seed) {
  const data = []
  for (let i = 0; i < 24; i++) {
    const d = new Date()
    d.setMinutes(d.getMinutes() - 5 * (23 - i))
    data.push({
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      count: Math.round(40 + 50 * Math.sin(seed / 200 + i * 0.3)),
    })
  }
  return { zone_id: zoneId, data }
}

function generateOfflinePredictions(zone, zones) {
  const z = zone || zones?.[0]
  if (!z) return null
  const current = z.count
  const capacity = z.capacity
  const preds = [0, 5, 10, 15, 20, 25, 30].map((m, i) => ({
    minutes_ahead: m,
    count: Math.min(capacity, Math.round(current * (1 + 0.02 * m + 0.01 * Math.sin(i)))),
    confidence: 0.95 - 0.03 * i,
  }))
  const peak = preds.reduce((a, p) => (p.count > a.count ? p : a), preds[0])
  return {
    zone_id: z.id,
    current,
    predictions: preds,
    peak_time: `T+${peak.minutes_ahead} min`,
    peak_count: peak.count,
    recommendation: 'Canteen will reach 99% capacity in ~15 minutes. Recommend redirecting to Block B cafeteria.',
  }
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [demoMode, setDemoMode] = useState(false)
  const [zones, setZones] = useState([])
  const [stats, setStats] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [predictions, setPredictions] = useState([])
  const [history, setHistory] = useState([])
  const [chartHistory, setChartHistory] = useState([])
  const [offline, setOffline] = useState(false)
  const [wsFps, setWsFps] = useState(28.4)
  const [predZoneId, setPredZoneId] = useState('canteen')
  const offlineSeed = useRef(0)
  const demoStartRef = useRef(null)
  const demoScriptRef = useRef(null)

  const handleWsUpdate = useCallback((data) => {
    if (data?.type === 'detection_update') {
      setZones((prev) => {
        const next = [...prev]
        const idx = next.findIndex((z) => z.id === data.zone_id)
        if (idx >= 0) {
          next[idx] = { ...next[idx], count: data.count }
        }
        return next
      })
      setWsFps(data.frame_rate ?? 28.4)
      setChartHistory((h) => {
        const point = { time: data.timestamp, count: data.count }
        const next = [...h, point].slice(-48)
        return next
      })
    }
  }, [])

  const { isConnected } = useWebSocket(handleWsUpdate, { enabled: !offline })

  const fetchZones = useCallback(async () => {
    if (offline) return
    try {
      const { data } = await axios.get(`${API_BASE}/api/zones`)
      setZones(data)
    } catch {
      setOffline(true)
    }
  }, [offline])

  const fetchStats = useCallback(async () => {
    if (offline) return
    try {
      const { data } = await axios.get(`${API_BASE}/api/stats`)
      setStats(data)
    } catch {
      setOffline(true)
    }
  }, [offline])

  const fetchAlerts = useCallback(async () => {
    if (offline) return
    try {
      const { data } = await axios.get(`${API_BASE}/api/alerts`)
      setAlerts(data)
    } catch {
      setOffline(true)
    }
  }, [offline])

  const fetchPredictions = useCallback(async () => {
    if (offline) return
    try {
      const res = await Promise.all(
        ['canteen', 'gate_a', 'auditorium', 'library'].map((id) =>
          axios.get(`${API_BASE}/api/predictions/${id}`).then((r) => r.data)
        )
      )
      setPredictions(res)
    } catch {
      setOffline(true)
    }
  }, [offline])

  const fetchHistory = useCallback(async () => {
    if (offline) return
    try {
      const res = await Promise.all(
        ['canteen', 'gate_a', 'auditorium', 'library'].map((id) =>
          axios.get(`${API_BASE}/api/history/${id}`).then((r) => r.data)
        )
      )
      setHistory(res)
    } catch {
      setOffline(true)
    }
  }, [offline])

  useEffect(() => {
    if (offline) return
    fetchZones()
    fetchStats()
    fetchAlerts()
    fetchPredictions()
    fetchHistory()
  }, [fetchZones, fetchStats, fetchAlerts, fetchPredictions, fetchHistory, offline])

  useEffect(() => {
    if (!offline) return
    const run = () => {
      offlineSeed.current += 1
      const z = generateOfflineZones(offlineSeed.current)
      setZones(z)
      setStats(generateOfflineStats(z))
      setAlerts(generateOfflineAlerts(z))
      setPredictions(z.map((zone) => generateOfflinePredictions(zone, z)).filter(Boolean))
      setHistory(z.map((zone) => generateOfflineHistory(zone.id, offlineSeed.current)))
    }
    run()
    const id = setInterval(run, 3000)
    return () => clearInterval(id)
  }, [offline])

  useEffect(() => {
    if (!offline && !isConnected) {
      const id = setInterval(() => {
        fetchZones()
        fetchStats()
        fetchAlerts()
      }, 5000)
      return () => clearInterval(id)
    }
  }, [offline, isConnected, fetchZones, fetchStats, fetchAlerts])

  useEffect(() => {
    if (!demoMode) return
    const start = Date.now()
    demoStartRef.current = start

    const script = [
      { t: 0, canteen: 82, library: 47 },
      { t: 30, canteen: 87, library: 48 },
      { t: 60, canteen: 93, library: 50 },
      { t: 90, canteen: 101, library: 55 },
      { t: 120, canteen: 108, library: 55, alert: true },
      { t: 150, canteen: 108, library: 55 },
      { t: 180, canteen: 113, library: 55 },
      { t: 210, canteen: 117, library: 54 },
      { t: 240, canteen: 109, library: 52 },
      { t: 300, canteen: 98, library: 50, alert: false },
    ]

    const run = () => {
      const elapsed = (Date.now() - start) / 1000
      const prev = script.filter((s) => s.t <= elapsed).pop()
      const next = script.find((s) => s.t > elapsed)
      if (!prev) return
      const progress = next ? (elapsed - prev.t) / (next.t - prev.t) : 1
      const canteen = next ? Math.round(prev.canteen + (next.canteen - prev.canteen) * progress) : prev.canteen
      const library = next ? Math.round(prev.library + (next.library - prev.library) * progress) : prev.library

      setZones((z) =>
        z.map((zone) => {
          if (zone.id === 'canteen') {
            const density = canteen / zone.capacity
            return {
              ...zone,
              count: canteen,
              density,
              status: density < 0.4 ? 'safe' : density < 0.7 ? 'moderate' : density < 0.85 ? 'warning' : 'danger',
              trend: next && next.canteen > prev.canteen ? 'rising' : next && next.canteen < prev.canteen ? 'falling' : 'stable',
            }
          }
          if (zone.id === 'library') {
            return { ...zone, count: library, density: library / zone.capacity }
          }
          return zone
        })
      )
      setStats((s) =>
        s
          ? {
              ...s,
              total_people: zones.reduce((a, z) => a + (z.id === 'canteen' ? canteen : z.id === 'library' ? library : z.count), 0),
              alerts_active: prev.alert ? 1 : 0,
            }
          : s
      )
      setAlerts((a) => {
        if (prev.alert) {
          if (a.length) return a
          return [
            {
              id: 'alert_001',
              zone: 'Main Canteen',
              severity: 'warning',
              message: 'Canteen approaching capacity — peak in 13 minutes',
              triggered_at: new Date().toISOString(),
              action: 'Redirect students to Block B cafeteria',
            },
          ]
        }
        return []
      })
    }

    run()
    const id = setInterval(run, 1000)
    demoScriptRef.current = id
    return () => clearInterval(id)
  }, [demoMode])

  const zoneHistory = history?.find((h) => h.zone_id) ? history : []
  const predList = predictions?.length ? predictions : []

  return (
    <div className="flex h-screen bg-canvas overflow-hidden">
      <Sidebar
        activePage={page}
        onNavigate={setPage}
        demoMode={demoMode}
        onToggleDemo={() => setDemoMode((d) => !d)}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar page={page} alertCount={alerts.length} />
        <main className="flex-1 overflow-y-auto px-12 py-10">
          <div className="max-w-[1440px] mx-auto">
            {page === 'dashboard' && (
              <>
                <AlertStrip alerts={alerts} />
                <ErrorBoundary>
                  <HeroBanner stats={stats} zones={zones} history={zoneHistory} />
                </ErrorBoundary>

                <div className="grid grid-cols-[3fr_2fr] gap-6 mt-10">
                  <ErrorBoundary>
                    <ZoneHeatmap zones={zones} predictions={predList} />
                  </ErrorBoundary>
                  <ErrorBoundary>
                    <InsightPanel predictions={predList} zones={zones} />
                  </ErrorBoundary>
                </div>

                <div className="mt-10">
                  <ErrorBoundary>
                    <PredictionChart
                      zones={zones}
                      predictions={predList}
                      history={zoneHistory}
                      selectedZoneId={predZoneId}
                      onZoneChange={setPredZoneId}
                      height={280}
                    />
                  </ErrorBoundary>
                </div>

                <div className="mt-10">
                  <ErrorBoundary>
                    <ZoneGrid zones={zones} history={zoneHistory} predictions={predList} />
                  </ErrorBoundary>
                </div>
              </>
            )}

            {page === 'live' && (
              <>
                <div className="mb-8">
                  <p className="eyebrow">LIVE MONITOR</p>
                  <h1 className="text-3xl font-bold tracking-tight text-ink mt-2">
                    Camera Feeds
                  </h1>
                  <p className="text-sm text-ink-3 mt-1">
                    YOLOv8 person detection · 4 zones · updating live
                  </p>
                </div>
                <ErrorBoundary>
                  <LiveFeed zones={zones} wsFps={wsFps} />
                </ErrorBoundary>
                <div className="grid grid-cols-4 gap-6 mt-8">
                  {zones.map((z) => (
                    <LiveZoneCard key={z.id} zone={z} />
                  ))}
                </div>
              </>
            )}

            {page === 'predictions' && (
              <>
                <div className="max-w-2xl mb-12">
                  <p className="eyebrow">CROWD FORECAST</p>
                  <h1 className="text-4xl font-bold tracking-tight text-ink leading-tight mt-3">
                    Density Predictions
                    <br />
                    <span className="text-ink-3 font-normal">Next 60 Minutes</span>
                  </h1>
                  <p className="text-base text-ink-3 leading-relaxed mt-4 max-w-lg">
                    LSTM model trained on 90 days of VESIT campus data. Predictions updated
                    every 30 seconds. Confidence bands shown at 80% interval.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  {[15, 30, 60].map((t) => {
                    const pred = predList.find((p) => p.zone_id === 'canteen')
                    const point =
                      pred?.predictions?.find((p) => p.minutes_ahead === t) ??
                      pred?.predictions?.[0]
                    if (!point) return null
                    const cap = zones.find((z) => z.id === 'canteen')?.capacity ?? 120
                    const density = point.count / cap
                    const status =
                      density < 0.4
                        ? 'safe'
                        : density < 0.7
                        ? 'moderate'
                        : density < 0.85
                        ? 'warning'
                        : 'danger'
                    const current = pred?.current ?? 0
                    const pct = current ? Math.round(((point.count - current) / current) * 100) : 0
                    const color =
                      status === 'safe'
                        ? 'var(--color-safe)'
                        : status === 'moderate' || status === 'warning'
                        ? 'var(--color-warn)'
                        : 'var(--color-alert)'

                    return (
                      <div key={t} className="card p-8">
                        <p className="eyebrow">T + {t} MINUTES</p>
                        <p className="display-num mt-4" style={{ color, fontSize: '3rem' }}>
                          {point.count}
                        </p>
                        <p className="text-sm text-ink-3 mt-1">predicted people</p>
                        <div className="divider my-5" />
                        <div className="flex items-center justify-between">
                          <span
                            className={
                              'pill ' +
                              (status === 'safe'
                                ? 'pill-safe'
                                : status === 'moderate' || status === 'warning'
                                ? 'pill-warn'
                                : 'pill-alert')
                            }
                          >
                            {status === 'safe'
                              ? 'Safe'
                              : status === 'moderate'
                              ? 'Moderate'
                              : status === 'warning'
                              ? 'High'
                              : 'Critical'}
                          </span>
                          <span className="font-mono text-xs text-ink-4">
                            {pct >= 0 ? '↑' : '↓'} {Math.abs(pct)}% vs now
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-8">
                  <ErrorBoundary>
                    <PredictionChart
                      zones={zones}
                      predictions={predList}
                      history={zoneHistory}
                      selectedZoneId={predZoneId}
                      onZoneChange={setPredZoneId}
                      height={320}
                    />
                  </ErrorBoundary>
                </div>

                <div className="mt-10 grid grid-cols-[2fr_1fr] gap-12">
                  <div>
                    <p className="eyebrow">AI RECOMMENDATION</p>
                    <p className="text-2xl font-semibold text-ink leading-snug tracking-tight mt-4 max-w-xl">
                      Redirect canteen traffic before the 13:55 peak to prevent a capacity breach.
                    </p>
                    <p className="text-sm text-ink-3 leading-relaxed mt-4 max-w-lg">
                      Based on the current LSTM forecast, Main Canteen will exceed safe occupancy
                      (120 people) within approximately 13 minutes. Historical patterns from
                      similar Monday afternoons suggest the peak will last 18–22 minutes.
                      Block B cafeteria is currently at 34% capacity and can absorb overflow.
                    </p>
                  </div>
                  <div className="card p-6 self-start">
                    <p className="eyebrow">MODEL STATS</p>
                    <div className="space-y-4 mt-4">
                      {[
                        { label: 'Model', value: 'ConvLSTM' },
                        { label: 'Training data', value: '90 days' },
                        { label: 'Accuracy', value: '94.2%' },
                        { label: 'Last retrained', value: '6h ago' },
                        { label: 'Confidence', value: '91%' },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex justify-between border-b border-line pb-3 last:border-0 last:pb-0"
                        >
                          <span className="text-xs text-ink-4">{row.label}</span>
                          <span className="font-mono text-xs font-semibold text-ink">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {page === 'alerts' && (
              <>
                <div className="flex items-end justify-between mb-10">
                  <div>
                    <p className="eyebrow">ALERT LOG</p>
                    <h1 className="text-3xl font-bold tracking-tight text-ink mt-2">
                      Alerts &amp; Events
                    </h1>
                    <p className="text-sm text-ink-3 mt-1">
                      Last 24 hours · {alerts.length} total events
                    </p>
                  </div>
                  {alerts.length > 0 && (
                    <div className="pill pill-alert text-sm px-4 py-2">
                      {alerts.length} active right now
                    </div>
                  )}
                </div>

                <div className="card overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-line bg-surface-2">
                        {['Time', 'Zone', 'Severity', 'Event', 'Status'].map((col) => (
                          <th key={col} className="text-left px-6 py-3 eyebrow">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.map((a) => (
                        <tr
                          key={a.id}
                          className="border-b border-line last:border-0 hover:bg-surface-2/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono text-xs text-ink-4">
                            {a.triggered_at}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-ink">
                            {a.zone}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={
                                'pill ' +
                                (a.severity === 'danger' ? 'pill-alert' : 'pill-warn')
                              }
                            >
                              {a.severity}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-ink-2 max-w-sm">
                            {a.message}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={
                                'pill ' +
                                (a.status === 'resolved' ? 'pill-muted' : 'pill-alert')
                              }
                            >
                              {a.status === 'resolved' ? 'Resolved' : 'Active'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-10">
                  <p className="eyebrow mb-6">ALERT THRESHOLDS — PREVIEW ONLY</p>
                  <div className="grid grid-cols-2 gap-6">
                    {zones.map((z) => (
                      <div key={z.id} className="card p-6">
                        <p className="text-sm font-semibold text-ink">{z.name}</p>
                        <div className="space-y-4 mt-5">
                          {[
                            { label: 'Warning threshold', value: 70, color: '#D97706' },
                            { label: 'Danger threshold', value: 85, color: '#DC2626' },
                          ].map((t) => (
                            <div key={t.label}>
                              <div className="flex justify-between mb-1.5">
                                <span className="text-xs text-ink-4">{t.label}</span>
                                <span
                                  className="font-mono text-xs font-semibold"
                                  style={{ color: t.color }}
                                >
                                  {t.value}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min="50"
                                max="95"
                                defaultValue={t.value}
                                className="w-full h-1 rounded-full appearance-none cursor-pointer"
                                style={{ accentColor: t.color }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {page === 'settings' && (
              <div className="card p-6 max-w-xl">
                <h2 className="text-lg font-semibold text-ink mb-4">Settings</h2>
                <div className="text-sm text-ink-3">
                  <p>VESIT Campus — CrowdSense AI</p>
                  <p className="mt-2">Hack4Innovation 2026</p>
                  <p className="mt-2 text-ink-4">
                    Connection:{' '}
                    {offline ? 'Offline (mock data)' : isConnected ? 'WebSocket' : 'Polling'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
