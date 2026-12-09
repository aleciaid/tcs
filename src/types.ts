export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type Priority = 'low' | 'medium' | 'high'

export interface Comment {
  id: number | string
  body: string
  internal?: boolean
  created_at?: string
  user?: { name?: string } | null
}

export interface Ticket {
  id: number | string
  subject: string
  description?: string
  status: TicketStatus
  priority: Priority
  customer_id?: number | string
  notes?: string
  created_at?: string
  updated_at?: string
  comments?: Comment[]
}

export interface StatusCounts {
  all: number
  open: number
  in_progress: number
  resolved: number
  closed: number
}

export const STATUS_META: Record<TicketStatus, { label: string; dot: string; badge: string }> = {
  open: { label: 'Open', dot: 'bg-blue-500', badge: 'bg-blue-100 text-blue-800' },
  in_progress: { label: 'In progress', dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800' },
  resolved: { label: 'Resolved', dot: 'bg-teal-500', badge: 'bg-teal-100 text-teal-800' },
  closed: { label: 'Closed', dot: 'bg-slate-500', badge: 'bg-slate-200 text-slate-700' },
}

export const PRIORITY_META: Record<Priority, { label: string; badge: string }> = {
  low: { label: 'Low', badge: 'bg-green-100 text-green-800' },
  medium: { label: 'Medium', badge: 'bg-yellow-100 text-yellow-800' },
  high: { label: 'High', badge: 'bg-red-100 text-red-800' },
}

export const STATUS_OPTIONS = Object.keys(STATUS_META) as TicketStatus[]

function humanize(value: unknown): string {
  const spaced = String(value ?? '')
    .replace(/[_-]+/g, ' ')
    .trim()
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : 'Unknown'
}

export function statusMeta(status: unknown): { label: string; dot: string; badge: string } {
  return (
    STATUS_META[status as TicketStatus] ?? {
      label: humanize(status),
      dot: 'bg-slate-400',
      badge: 'bg-slate-100 text-slate-700',
    }
  )
}

export function priorityMeta(priority: unknown): { label: string; badge: string } {
  return (
    PRIORITY_META[priority as Priority] ?? {
      label: humanize(priority),
      badge: 'bg-slate-100 text-slate-700',
    }
  )
}
