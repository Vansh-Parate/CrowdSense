import { Activity, AlertTriangle, LayoutGrid, Users } from 'lucide-react'
import { useCountUp } from '../hooks/useCountUp'

function StatCard({ icon, iconClass, value, label, trend }) {
  const animated = useCountUp(value ?? 0)

  const trendColor =
    trend && trend.direction === 'up'
      ? 'text-danger'
      : trend && trend.direction === 'down'
      ? 'text-emerald'
      : 'text-text-muted'

  return (
    <div className="bg-bg-card border border-border rounded-[12px] p-5">
      <div className="flex items-start justify-between">
        <div
          className={[
            'w-9 h-9 rounded-lg flex items-center justify-center',
            iconClass,
          ].join(' ')}
        >
          {icon}
        </div>
        {trend && (
          <div className={`text-xs flex items-center gap-0.5 ${trendColor}`}>
            <span>{trend.label}</span>
          </div>
        )}
      </div>
      <div className="text-4xl font-bold font-tabular text-text-primary mt-3">
        {animated}
      </div>
      <div className="text-sm text-text-muted mt-1">{label}</div>
    </div>
  )
}

export function StatsRow({ stats, zones }) {
  const totalPeople = stats?.total_people ?? 0
  const zonesMonitored = stats?.zones_monitored ?? zones.length
  const alertsActive = stats?.alerts_active ?? 0
  const avgDensity = stats?.avg_density ?? 0

  return (
    <div className="grid grid-cols-4 gap-4">
      <StatCard
        icon={<Users size={18} className="text-cyan" />}
        iconClass="bg-cyan/10"
        value={totalPeople}
        label="People Detected"
        trend={{ direction: 'up', label: '+12 vs last 5 min' }}
      />
      <StatCard
        icon={<LayoutGrid size={18} className="text-violet" />}
        iconClass="bg-violet/10"
        value={zonesMonitored}
        label="Zones Monitored"
        trend={{ direction: 'stable', label: 'Live coverage' }}
      />
      <StatCard
        icon={<AlertTriangle size={18} className="text-danger" />}
        iconClass="bg-danger/10"
        value={alertsActive}
        label="Active Alerts"
        trend={{
          direction: alertsActive > 0 ? 'up' : 'down',
          label: alertsActive > 0 ? 'Attention required' : 'All clear',
        }}
      />
      <StatCard
        icon={<Activity size={18} className="text-amber" />}
        iconClass="bg-amber/10"
        value={Math.round(avgDensity * 100)}
        label="Avg. Campus Density (%)"
        trend={{ direction: 'up', label: 'Peak near canteen' }}
      />
    </div>
  )
}

