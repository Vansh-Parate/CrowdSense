export function AlertStrip({ alerts }) {
  const active = alerts && alerts.length > 0 ? alerts[0] : null
  if (!active) return null

  const isDanger = active.severity === 'danger'

  return (
    <div
      className={
        'animate-[slide-in-top_0.25s_ease-out] mb-6 relative ' +
        (isDanger ? 'bg-alert-bg border-b border-alert/20' : 'bg-warn-bg border-b border-warn/20')
      }
    >
      <div
        className={
          'absolute inset-y-0 left-0 w-1 ' +
          (isDanger ? 'bg-alert' : 'bg-warn')
        }
      />
      <div className="px-12 py-3 pl-14 flex items-center justify-between">
        <div className="flex items-center text-sm">
          <span className={`eyebrow mr-4 ${isDanger ? 'text-alert' : 'text-warn'}`}>
            {isDanger ? 'CRITICAL' : 'WARNING'}
          </span>
          <span className="text-ink-2 font-medium">
            {active.message}
          </span>
          {active.action && (
            <span className={isDanger ? 'text-alert ml-4 font-medium' : 'text-warn ml-4 font-medium'}>
              → {active.action}
            </span>
          )}
        </div>
        <div className="flex items-center gap-6 text-xs">
          <span className="font-mono text-ink-4">Dismisses in 30s</span>
          <button
            type="button"
            className="text-ink-3 hover:text-ink underline underline-offset-2"
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  )
}

