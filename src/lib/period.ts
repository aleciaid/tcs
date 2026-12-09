export type PeriodKey = 'all' | 'today' | '7d' | '30d' | '90d'

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
]

export function periodLabel(key: PeriodKey): string {
  return PERIOD_OPTIONS.find((o) => o.value === key)?.label ?? 'All time'
}

function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function periodRange(key: PeriodKey, now = new Date()): { from: string; to: string } {
  if (key === 'all') return { from: '', to: '' }
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (key === '7d') start.setDate(start.getDate() - 6)
  if (key === '30d') start.setDate(start.getDate() - 29)
  if (key === '90d') start.setDate(start.getDate() - 89)
  return { from: formatDate(start), to: formatDate(now) }
}
