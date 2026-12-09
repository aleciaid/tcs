import type { Ticket, TicketStatus } from '../types.ts'
import { STATUS_OPTIONS } from '../types.ts'

export interface DailyTicketRow {
  id: number | string
  subject: string
  status: string
  priority: string
  createdAt?: string
  durationMinutes: number | null
}

export interface DailyReport {
  date: string
  total: number
  counts: Record<TicketStatus, number>
  resolved: number
  averageMinutes: number | null
  checkedInAt: string
  checkedOutAt: string
  shiftMinutes: number | null
  tickets: DailyTicketRow[]
}

export interface SavedReport extends DailyReport {
  id: string
  savedAt: string
}

export function localDateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

function isSameLocalDay(date: Date, ref: Date): boolean {
  return (
    date.getFullYear() === ref.getFullYear() &&
    date.getMonth() === ref.getMonth() &&
    date.getDate() === ref.getDate()
  )
}

function minutesBetween(start: Date, end: Date): number | null {
  const minutes = (end.getTime() - start.getTime()) / 60_000
  return Number.isFinite(minutes) && minutes >= 0 ? Math.round(minutes) : null
}

function isResolved(status: string): boolean {
  return status === 'resolved' || status === 'closed'
}

export function buildDailyReport(
  tickets: Ticket[],
  checkedInAt: string,
  now = new Date(),
): DailyReport {
  const emptyCounts = (): Record<TicketStatus, number> => ({
    open: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
  })

  const rows: DailyTicketRow[] = []
  const durations: number[] = []

  for (const ticket of tickets) {
    if (!ticket.created_at) continue
    const created = new Date(ticket.created_at)
    if (Number.isNaN(created.getTime())) continue
    if (!isSameLocalDay(created, now)) continue

    let durationMinutes: number | null = null
    if (isResolved(ticket.status) && ticket.updated_at) {
      const updated = new Date(ticket.updated_at)
      if (!Number.isNaN(updated.getTime()) && updated >= created) {
        durationMinutes = minutesBetween(created, updated)
        if (durationMinutes !== null) durations.push(durationMinutes)
      }
    }

    rows.push({
      id: ticket.id,
      subject: ticket.subject,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.created_at,
      durationMinutes,
    })
  }

  rows.sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))

  const counts = emptyCounts()
  for (const row of rows) {
    if ((STATUS_OPTIONS as string[]).includes(row.status)) {
      counts[row.status as TicketStatus] += 1
    }
  }

  const averageMinutes = durations.length
    ? Math.round((durations.reduce((sum, d) => sum + d, 0) / durations.length) * 10) / 10
    : null

  const checkin = new Date(checkedInAt)
  const shiftMinutes = Number.isNaN(checkin.getTime())
    ? null
    : minutesBetween(checkin, now)

  return {
    date: localDateKey(now),
    total: rows.length,
    counts,
    resolved: counts.resolved + counts.closed,
    averageMinutes,
    checkedInAt,
    checkedOutAt: now.toISOString(),
    shiftMinutes,
    tickets: rows,
  }
}

export function formatMinutes(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  const total = Math.max(0, Math.round(value))
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}
