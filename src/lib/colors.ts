import type { TicketStatus } from '../types.ts'

export const STATUS_COLORS: Record<TicketStatus, string> = {
  open: '#3b82f6',
  in_progress: '#f59e0b',
  resolved: '#14b8a6',
  closed: '#64748b',
}
