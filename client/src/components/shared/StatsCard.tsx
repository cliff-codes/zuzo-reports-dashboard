import type { LucideIcon } from 'lucide-react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '../../lib/utils'

interface StatsCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: number        // percentage change, positive = up
  trendLabel?: string  // e.g. "vs yesterday"
  color?: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'cyan'
  subtitle?: string
}

const colorMap = {
  blue:   { bg: 'bg-blue-50',   icon: 'text-blue-600',   ring: 'bg-blue-100' },
  green:  { bg: 'bg-green-50',  icon: 'text-green-600',  ring: 'bg-green-100' },
  amber:  { bg: 'bg-amber-50',  icon: 'text-amber-600',  ring: 'bg-amber-100' },
  red:    { bg: 'bg-red-50',    icon: 'text-red-600',    ring: 'bg-red-100' },
  purple: { bg: 'bg-purple-50', icon: 'text-purple-600', ring: 'bg-purple-100' },
  cyan:   { bg: 'bg-cyan-50',   icon: 'text-cyan-600',   ring: 'bg-cyan-100' },
}

export default function StatsCard({ title, value, icon: Icon, trend, trendLabel, color = 'blue', subtitle }: StatsCardProps) {
  const colors = colorMap[color]

  const TrendIcon = trend === undefined || trend === 0 ? Minus : trend > 0 ? TrendingUp : TrendingDown
  const trendColor = trend === undefined || trend === 0 ? 'text-slate-400' : trend > 0 ? 'text-green-600' : 'text-red-500'

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', colors.ring)}>
          <Icon className={cn('w-4.5 h-4.5', colors.icon)} style={{ width: '18px', height: '18px' }} />
        </div>
        {trend !== undefined && (
          <div className={cn('flex items-center gap-1 text-xs font-medium', trendColor)}>
            <TrendIcon className="w-3 h-3" />
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-slate-500 text-xs font-medium">{title}</p>
        <p className="text-slate-900 text-2xl font-bold mt-0.5 leading-tight">{value}</p>
        {(subtitle || trendLabel) && (
          <p className="text-slate-400 text-xs mt-1">{subtitle ?? trendLabel}</p>
        )}
      </div>
    </div>
  )
}
