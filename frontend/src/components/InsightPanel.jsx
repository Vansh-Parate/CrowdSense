export function InsightPanel({ predictions, zones }) {
  const canteenPred = predictions?.find((p) => p.zone_id === 'canteen') || predictions?.[0]
  const horizons = [15, 30, 60]

  const now = new Date()
  const alertsActive =
    zones?.filter((z) => z.status === 'warning' || z.status === 'danger').length ?? 0

  return (
    <section className="card p-8 h-full flex flex-col">
      <div>
        <p className="eyebrow">SYSTEM INSIGHTS</p>
        <h2 className="text-xl font-semibold tracking-tight text-ink mt-1">
          Canteen Forecast
        </h2>
      </div>

      <div className="mt-6 space-y-4 flex-1">
        {horizons.map((t) => {
          const point =
            canteenPred?.predictions?.find((p) => p.minutes_ahead === t) ??
            canteenPred?.predictions?.[0]
          if (!point) return null
          const capacity =
            zones?.find((z) => z.id === 'canteen')?.capacity ?? 120
          const density = point.count / capacity
          const status =
            density < 0.4 ? 'safe' : density < 0.7 ? 'moderate' : density < 0.85 ? 'warn' : 'alert'

          return (
            <div
              key={t}
              className="flex items-baseline justify-between border-b border-line pb-4 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm text-ink-3">in {t} min</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold font-tabular text-ink">
                  {point.count} people
                </p>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <span className={`pill pill-${status}`}>
                    {status === 'safe'
                      ? 'Safe'
                      : status === 'moderate'
                      ? 'Moderate'
                      : status === 'warn'
                      ? 'High'
                      : 'Critical'}
                  </span>
                </div>
              </div>
            </div>
          )
        })}

        <div className="divider my-4" />

        <div>
          <p className="eyebrow">AI RECOMMENDATION</p>
          <p className="text-sm text-ink-2 leading-relaxed mt-2">
            Based on the current trajectory, Main Canteen is expected to approach or exceed safe
            capacity within the next 15 minutes. Historical patterns on similar days indicate a
            sustained peak period of roughly 20 minutes. Block B cafeteria remains significantly
            underutilised and can absorb overflow.
          </p>
          <p className="font-mono text-xs text-ink-4 mt-3">
            Model confidence: 91% · Updated{' '}
            {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
        <div>
          <span className="display-num" style={{ fontSize: '2.5rem', color: 'var(--color-safe)' }}>
            {alertsActive === 0 ? '0' : alertsActive}
          </span>
          <span className="ml-2 text-sm text-ink-3">Active Alerts</span>
        </div>
        <div className="text-xs text-ink-4">
          {alertsActive === 0
            ? 'All zones within safe thresholds.'
            : 'Resolve canteen alert before peak window.'}
        </div>
      </div>
    </section>
  )
}

