import { Bell } from 'lucide-react'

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
    <header className="h-14 bg-bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
      <div className="flex items-baseline gap-2">
        <h1 className="text-lg font-semibold text-text-primary">{pageTitle}</h1>
        <span className="text-sm text-text-muted">/ {page}</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="bg-emerald/10 text-emerald text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
          <span className="live-dot scale-75" />
          <span>All Systems Operational</span>
        </div>
        <div className="relative">
          <Bell size={18} className="text-text-secondary" />
          {alertCount > 0 && (
            <div className="absolute -top-1 -right-1 bg-danger text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              {alertCount}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

