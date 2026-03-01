import { useState, useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'

const DISMISS_SECONDS = 30

export function AlertBanner({ alerts, onAcknowledge }) {
  const [dismissCountdown, setDismissCountdown] = useState(DISMISS_SECONDS)
  const [acknowledged, setAcknowledged] = useState(new Set())

  const activeAlerts = (alerts || []).filter((a) => !acknowledged.has(a.id))

  useEffect(() => {
    if (activeAlerts.length === 0) return
    setDismissCountdown(DISMISS_SECONDS)
  }, [activeAlerts.length])

  useEffect(() => {
    if (activeAlerts.length === 0) return
    const id = setInterval(() => {
      setDismissCountdown((c) => {
        if (c <= 1) {
          activeAlerts.forEach((a) => {
            setAcknowledged((s) => new Set([...s, a.id]))
            onAcknowledge?.(a.id)
          })
          return DISMISS_SECONDS
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [activeAlerts, onAcknowledge])

  if (activeAlerts.length === 0) return null

  const alert = activeAlerts[0]
  const isDanger = alert.severity === 'danger'

  return (
    <div className="alert-slide-down mb-6">
      <div
        className={
          isDanger
            ? 'backdrop-blur-md bg-danger/10 border-l-4 border-danger rounded-r-lg'
            : 'backdrop-blur-md bg-amber/10 border-l-4 border-amber rounded-r-lg'
        }
      >
        <div className="flex items-start justify-between p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={20}
              className={isDanger ? 'text-danger' : 'text-amber'}
            />
            <div>
              <div className={`text-xs font-bold uppercase ${isDanger ? 'text-danger' : 'text-amber'}`}>
                {isDanger ? '🚨 CRITICAL' : '⚠ WARNING'}
              </div>
              <div className="text-sm font-medium text-text-primary mt-0.5">
                {alert.message}
              </div>
              {alert.action && (
                <div className="text-xs text-text-secondary mt-1 ">→ {alert.action}</div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted font-mono-data">
              Auto-dismiss in {dismissCountdown}s
            </span>
            <button
              type="button"
              onClick={() => {
                setAcknowledged((s) => new Set([...s, alert.id]))
                onAcknowledge?.(alert.id)
              }}
              className={`border border-current text-current text-xs px-3 py-1 rounded-full hover:bg-current/10 ${
                isDanger ? 'text-danger' : 'text-amber'
              }`}
            >
              Acknowledge
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
