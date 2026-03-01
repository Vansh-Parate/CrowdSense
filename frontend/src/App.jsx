import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { CheckCircle, Cpu } from 'lucide-react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { StatsRow } from './components/StatsRow'
import { ZoneCard } from './components/ZoneCard'
import { ZoneHeatmap } from './components/ZoneHeatmap'
import { LiveFeed } from './components/LiveFeed'
import { PredictionChart } from './components/PredictionChart'
import { AlertBanner } from './components/AlertBanner'
import { useWebSocket } from './hooks/useWebSocket'
import { useCountUp } from './hooks/useCountUp'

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
    <div className="flex h-screen bg-bg-base overflow-hidden">
      <Sidebar activePage={page} onNavigate={setPage} demoMode={demoMode} onToggleDemo={() => setDemoMode((d) => !d)} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar page={page} alertCount={alerts.length} />
        <main className="flex-1 overflow-y-auto p-6">
          {page === 'dashboard' && (
            <>
              {alerts.length > 0 && <AlertBanner alerts={alerts} />}
              <ErrorBoundary>
                <StatsRow stats={stats} zones={zones} />
              </ErrorBoundary>
              <div className="grid grid-cols-5 gap-4 mt-4">
                <div className="col-span-3">
                  <ErrorBoundary>
                    <ZoneHeatmap zones={zones} predictions={predList} />
                  </ErrorBoundary>
                </div>
                <div className="col-span-2">
                  <div className="bg-bg-card border border-border rounded-[12px] p-5 h-full">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">
                        Active Alerts
                      </span>
                      {alerts.length > 0 && (
                        <span className="bg-danger/10 text-danger rounded-full px-2 text-xs">{alerts.length}</span>
                      )}
                    </div>
                    {alerts.length > 0 ? (
                      <div className="space-y-2">
                        {alerts.map((a) => (
                          <div key={a.id} className="flex items-start gap-2 text-sm">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                                a.severity === 'danger' ? 'bg-danger' : 'bg-amber'
                              }`}
                            />
                            <div>
                              <div className="font-medium text-text-primary">{a.zone}</div>
                              <div className="text-xs text-text-muted">{a.message}</div>
                              <div className="text-xs text-text-muted font-mono-data mt-0.5">{a.triggered_at}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-emerald">
                        <CheckCircle size={32} />
                        <span className="text-sm mt-2">All Clear</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <ErrorBoundary>
                  <PredictionChart
                    zones={zones}
                    predictions={predList}
                    history={zoneHistory}
                    selectedZoneId={predZoneId}
                    onZoneChange={setPredZoneId}
                    height={260}
                  />
                </ErrorBoundary>
              </div>
              <div className="grid grid-cols-4 gap-4 mt-4">
                {zones.map((z) => (
                  <ErrorBoundary key={z.id}>
                    <ZoneCard zone={z} history={zoneHistory.find((h) => h.zone_id === z.id)} />
                  </ErrorBoundary>
                ))}
              </div>
            </>
          )}

          {page === 'live' && (
            <>
              <ErrorBoundary>
                <LiveFeed zones={zones} wsFps={wsFps} />
              </ErrorBoundary>
              <div className="grid grid-cols-4 gap-4 mt-4">
                {zones.map((z) => (
                  <LiveZoneCard key={z.id} zone={z} />
                ))}
              </div>
            </>
          )}

          {page === 'predictions' && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-4">
                {[15, 30, 60].map((m) => {
                  const pred = predList.find((p) => p.zone_id === 'canteen')
                  const point = pred?.predictions?.find((p) => p.minutes_ahead === m) ?? pred?.predictions?.[0]
                  const count = point?.count ?? 0
                  const cap = zones.find((z) => z.id === 'canteen')?.capacity ?? 120
                  const density = count / cap
                  const status = density < 0.4 ? 'safe' : density < 0.7 ? 'moderate' : density < 0.85 ? 'warning' : 'danger'
                  const current = pred?.current ?? 0
                  const pct = current ? Math.round(((count - current) / current) * 100) : 0
                  return (
                    <div key={m} className="bg-bg-card border border-border rounded-[12px] p-5">
                      <div className="text-xs uppercase text-text-muted">T+{m} min</div>
                      <div
                        className={`text-4xl font-bold font-tabular mt-2 ${
                          status === 'safe'
                            ? 'text-emerald'
                            : status === 'moderate' || status === 'warning'
                            ? 'text-amber'
                            : 'text-danger'
                        }`}
                      >
                        {count}
                      </div>
                      <span
                        className={`inline-block mt-2 rounded-full text-xs px-2 py-0.5 ${
                          status === 'safe'
                            ? 'bg-emerald/10 text-emerald'
                            : status === 'moderate' || status === 'warning'
                            ? 'bg-amber/10 text-amber'
                            : 'bg-danger/10 text-danger'
                        }`}
                      >
                        {status.toUpperCase()}
                      </span>
                      <div className="text-xs text-text-muted mt-1">
                        {pct >= 0 ? '↑' : '↓'} {Math.abs(pct)}% {pct >= 0 ? 'above' : 'below'} current
                      </div>
                    </div>
                  )
                })}
              </div>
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
              {predList[0]?.recommendation && (
                <div className="bg-violet/5 border border-violet/20 rounded-[12px] p-5 mt-4">
                  <div className="flex items-center gap-2">
                    <Cpu size={18} className="text-violet" />
                    <span className="text-sm font-semibold text-violet">AI Recommendation</span>
                  </div>
                  <p className="text-sm text-text-primary mt-2">{predList[0].recommendation}</p>
                  <div className="text-xs text-text-muted mt-2">Model confidence: 91%</div>
                </div>
              )}
            </>
          )}

          {page === 'alerts' && (
            <>
              <div className="bg-bg-card border border-border rounded-[12px] p-5">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-text-muted uppercase tracking-widest">
                      <th className="text-left py-3">Time</th>
                      <th className="text-left py-3">Zone</th>
                      <th className="text-left py-3">Severity</th>
                      <th className="text-left py-3">Message</th>
                      <th className="text-left py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...alerts, { id: 'r1', zone: 'Main Canteen', severity: 'warning', message: 'Capacity exceeded 70%', triggered_at: '2026-03-01T12:15', status: 'resolved' }].map((a) => (
                      <tr key={a.id} className="border-b border-border/50 py-3">
                        <td className="py-3 font-mono-data text-text-secondary">{a.triggered_at}</td>
                        <td className="py-3 text-text-primary">{a.zone}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full text-xs px-2 py-0.5 ${
                              a.severity === 'danger' ? 'bg-danger/10 text-danger' : 'bg-amber/10 text-amber'
                            }`}
                          >
                            {a.severity?.toUpperCase() ?? 'WARNING'}
                          </span>
                        </td>
                        <td className="py-3 text-text-primary">{a.message}</td>
                        <td className="py-3">
                          <span className={a.status === 'resolved' ? 'text-emerald' : 'text-danger'}>
                            {a.status === 'resolved' ? 'Resolved' : 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-bg-card border border-border rounded-[12px] p-5 mt-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-text-primary">Alert Thresholds</span>
                  <span className="bg-bg-elevated text-text-muted text-xs px-2 py-0.5 rounded">Preview Only</span>
                </div>
                {zones.map((z) => (
                  <div key={z.id} className="mb-4 last:mb-0">
                    <div className="text-sm font-medium text-text-primary mb-2">{z.name}</div>
                    <div className="flex gap-4">
                      <div>
                        <label className="text-xs text-text-muted">Warning %</label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          defaultValue="70"
                          className="w-24 accent-cyan"
                        />
                        <span className="text-xs text-text-muted ml-2">70%</span>
                      </div>
                      <div>
                        <label className="text-xs text-text-muted">Danger %</label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          defaultValue="85"
                          className="w-24 accent-cyan"
                        />
                        <span className="text-xs text-text-muted ml-2">85%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {page === 'settings' && (
            <div className="bg-bg-card border border-border rounded-[12px] p-5 max-w-xl">
              <h2 className="text-lg font-semibold text-text-primary mb-4">Settings</h2>
              <div className="text-sm text-text-secondary">
                <p>VESIT Campus — CrowdSense AI</p>
                <p className="mt-2">Hack4Innovation 2026</p>
                <p className="mt-2 text-text-muted">Connection: {offline ? 'Offline (mock data)' : isConnected ? 'WebSocket' : 'Polling'}</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
