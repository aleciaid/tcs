import type { TicketStatus } from '../types'

interface Props {
  active: TicketStatus | ''
  onChange: (status: TicketStatus | '') => void
}

const OPTIONS: { value: TicketStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

export function StatusSelect({ active, onChange }: Props) {
  return (
    <select
      aria-label="Filter by status"
      value={active}
      onChange={(e) => onChange(e.target.value as TicketStatus | '')}
      className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
    >
      {OPTIONS.map((o) => (
        <option key={o.value || 'all'} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
