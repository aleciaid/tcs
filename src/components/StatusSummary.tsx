import type { StatusCounts, TicketStatus } from '../types'

interface Props {
  counts: StatusCounts | null
  loading: boolean
  active: TicketStatus | ''
  onSelect: (status: TicketStatus | '') => void
}

const CARDS: { value: TicketStatus | ''; label: string; accent: string; ring: string }[] = [
  { value: '', label: 'All', accent: 'text-slate-900', ring: 'border-blue-500' },
  { value: 'open', label: 'Open', accent: 'text-blue-700', ring: 'border-blue-500' },
  { value: 'in_progress', label: 'In progress', accent: 'text-amber-700', ring: 'border-amber-500' },
  { value: 'resolved', label: 'Resolved', accent: 'text-teal-700', ring: 'border-teal-500' },
  { value: 'closed', label: 'Closed', accent: 'text-slate-600', ring: 'border-slate-500' },
]

export function StatusSummary({ counts, loading, active, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {CARDS.map((card) => {
        const isActive = active === card.value
        const count = counts ? counts[card.value === '' ? 'all' : card.value] : null
        return (
          <button
            key={card.value || 'all'}
            type="button"
            onClick={() => onSelect(card.value)}
            aria-pressed={isActive}
            className={`flex items-center justify-between gap-2 rounded-lg border-2 bg-white px-3 py-2 text-left shadow-sm transition-colors hover:bg-slate-50 ${
              isActive ? card.ring : 'border-transparent ring-1 ring-slate-200'
            }`}
          >
            <span className="text-xs font-medium text-slate-500">{card.label}</span>
            {loading && count === null ? (
              <span className="h-4 w-7 animate-pulse rounded bg-slate-200" aria-hidden="true" />
            ) : (
              <span className={`text-lg font-semibold tabular-nums ${card.accent}`}>
                {count ?? 0}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
