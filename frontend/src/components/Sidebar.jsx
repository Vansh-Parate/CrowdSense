import { useEffect, useState } from 'react'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'live', label: 'Live Monitor' },
  { id: 'predictions', label: 'Predictions' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'settings', label: 'Settings' },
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
    <aside className="w-60 bg-bg-card border-r border-border flex flex-col h-full shrink-0">
      <div className="px-6 py-5 flex items-center gap-2">
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 20C6 16 9 14 13 14C17 14 19 16 23 16C26 16 28 15 29 14"
            stroke="#00D4FF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M3 10C6 6 9 4 13 4C17 4 19 6 23 6C26 6 28 5 29 4"
            stroke="#00D4FF"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M3 26C6 22 9 20 13 20C17 20 19 22 23 22C26 22 28 21 29 20"
            stroke="#00D4FF"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
        <div className="flex items-center gap-1">
          <span className="font-bold text-lg text-text-primary">CrowdSense</span>
          <span className="bg-cyan/10 text-cyan text-xs px-1.5 py-0.5 rounded ml-1">
            AI
          </span>
        </div>
      </div>

      <div className="mt-8">
        <div className="text-xs font-semibold text-text-muted uppercase tracking-widest px-6 mb-2">
          Navigation
        </div>
        <nav className="flex flex-col">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activePage
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={[
                  'flex items-center gap-3 px-6 py-2.5 text-sm cursor-pointer transition-colors text-left border-l-2',
                  active
                    ? 'text-cyan bg-cyan/5 border-cyan font-medium'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated border-transparent',
                ].join(' ')}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-border" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <div className="mt-auto">
        <div className="border-t border-border mx-4 mb-4" />

        <div className="mx-4 mb-3 bg-bg-elevated rounded-lg p-3">
          <div className="text-xs font-semibold text-text-secondary">VESIT Campus</div>
          <div className="flex items-center mt-1 text-xs text-emerald">
            <span className="live-dot mr-2" />
            4 zones active
          </div>
        </div>

        <div className="text-center font-mono-data text-sm text-text-muted pb-3">
          {timeString}
        </div>

        <div className="px-4 pb-4 flex items-center justify-between text-xs text-text-muted">
          <span>Demo Mode</span>
          <button
            type="button"
            onClick={onToggleDemo}
            className={[
              'w-8 h-4 rounded-full relative cursor-pointer transition-colors',
              demoMode ? 'bg-cyan' : 'bg-bg-elevated',
            ].join(' ')}
          >
            <span
              className={[
                'absolute w-3 h-3 rounded-full bg-white top-0.5 transition-transform',
                demoMode ? 'translate-x-4.5' : 'translate-x-0.5',
              ].join(' ')}
            />
          </button>
        </div>
      </div>
    </aside>
  )
}

