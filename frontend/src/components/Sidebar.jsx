import { useEffect, useState } from 'react'
import { LayoutDashboard, Activity, LineChart, Bell, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live', label: 'Live Monitor', icon: Activity },
  { id: 'predictions', label: 'Predictions', icon: LineChart },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ activePage, onNavigate, demoMode, onToggleDemo }) {
  const [clock, setClock] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const timeString = clock.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <aside className="w-[220px] bg-surface border-r border-line flex flex-col h-full shrink-0">
      <div className="px-6 pt-8 pb-10">
        <div>
          <div className="text-base font-semibold tracking-tight text-ink">CrowdSense</div>
          <div className="text-xs text-ink-4 tracking-[0.18em] uppercase mt-1">
            AI Density Platform
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-2">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activePage
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={[
                'w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors',
                active
                  ? 'bg-indigo-soft text-indigo'
                  : 'text-ink-3 hover:text-ink hover:bg-surface-2',
              ].join(' ')}
            >
              <Icon size={16} className={active ? 'text-indigo' : 'text-ink-3'} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="mt-auto pb-8 px-4">
        <div className="card bg-surface-2 border-line p-4 mb-4">
          <div className="text-xs font-semibold text-ink-2">VESIT, Chembur</div>
          <div className="text-xs text-ink-4 mt-0.5">Mumbai, Maharashtra</div>
          <hr className="divider my-3" />
          <div className="flex items-center text-xs text-ink-3">
            <span className="beacon mr-2" />
            4 zones live
          </div>
        </div>

        <div className="text-center font-mono text-sm text-ink-4">
          {timeString}
        </div>

        <div className="flex items-center justify-between mt-3 px-1">
          <span className="text-xs text-ink-4">Demo</span>
          <button
            type="button"
            onClick={onToggleDemo}
            className={[
              'w-8 h-4 rounded-full relative cursor-pointer transition-colors',
              demoMode ? 'bg-indigo' : 'bg-surface-3',
            ].join(' ')}
          >
            <span
              className={[
                'absolute w-3 h-3 rounded-full bg-white top-0.5 transition-transform',
                demoMode ? 'translate-x-4' : 'translate-x-0.5',
              ].join(' ')}
            />
          </button>
        </div>
      </div>
    </aside>
  )
}

