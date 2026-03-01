export function TopBar({ page, alertCount }) {
  const pageTitle = (() => {
    switch (page) {
      case 'dashboard':
        return 'Dashboard'
      case 'live':
        return 'Live Monitor'
      case 'predictions':
        return 'Predictions'
      case 'alerts':
        return 'Alerts'
      case 'settings':
        return 'Settings'
      default:
        return 'Dashboard'
    }
  })()

  return (
    <header className="h-14 bg-surface border-b border-line flex items-center justify-between px-10 shrink-0">
      <div className="flex items-baseline gap-2">
        <h1 className="text-base font-semibold tracking-tight text-ink">{pageTitle}</h1>
        <span className="text-base text-ink-4">/ {page}</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs text-ink-3">
          <span className="beacon" />
          <span>Live</span>
        </div>
        <div className="w-px h-4 bg-line" />
        <div className="text-xs text-ink-3">
          {alertCount > 0 ? (
            <>
              <span className="text-alert font-semibold">{alertCount} alert{alertCount > 1 ? 's' : ''}</span>{' '}
              active
            </>
          ) : (
            'No active alerts'
          )}
        </div>
        <div className="w-px h-4 bg-line" />
        <div className="font-mono text-xs text-ink-4">
          {new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </div>
      </div>
    </header>
  )
}

