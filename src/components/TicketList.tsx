import type { Ticket, TicketStatus } from '../types'
import { TicketCard } from './TicketCard'

interface Props {
  tickets: Ticket[]
  loading: boolean
  apiKey: string
  onStatusChange: (id: Ticket['id'], status: TicketStatus) => Promise<void>
  onClose: (id: Ticket['id']) => Promise<void>
  onError: (message: string) => void
  onToast: (message: string) => void
}

export function TicketList({
  tickets,
  loading,
  apiKey,
  onStatusChange,
  onClose,
  onError,
  onToast,
}: Props) {
  if (loading && tickets.length === 0) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading tickets">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex gap-2">
              <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
            </div>
            <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm font-medium text-slate-700">No tickets found</p>
        <p className="mt-1 text-sm text-slate-500">Adjust your filters or create a new ticket.</p>
      </div>
    )
  }

  return (
    <div className={`space-y-3 ${loading ? 'opacity-60 transition-opacity' : ''}`}>
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          apiKey={apiKey}
          onStatusChange={onStatusChange}
          onClose={onClose}
          onError={onError}
          onToast={onToast}
        />
      ))}
    </div>
  )
}
