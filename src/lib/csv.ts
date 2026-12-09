import type { Ticket } from '../types.ts'
import { priorityMeta, statusMeta } from '../types.ts'
import type { DailyReport } from './shift.ts'

const HEADERS = ['ID', 'Subject', 'Status', 'Priority', 'Customer ID', 'Created at', 'Updated at', 'Notes']

function csvCell(value: unknown): string {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function ticketsToCsv(tickets: Ticket[]): string {
  const lines = [HEADERS.join(',')]
  for (const t of tickets) {
    lines.push(
      [
        t.id,
        t.subject,
        statusMeta(t.status).label,
        priorityMeta(t.priority).label,
        t.customer_id ?? '',
        t.created_at ?? '',
        t.updated_at ?? '',
        t.notes ?? '',
      ]
        .map(csvCell)
        .join(','),
    )
  }
  return lines.join('\r\n')
}

export function reportTicketsToCsv(report: DailyReport): string {
  const headers = ['ID', 'Subject', 'Status', 'Priority', 'Created at', 'Duration (minutes)']
  const lines = [headers.join(',')]
  for (const row of report.tickets) {
    lines.push(
      [
        row.id,
        row.subject,
        statusMeta(row.status).label,
        priorityMeta(row.priority).label,
        row.createdAt ?? '',
        row.durationMinutes ?? '',
      ]
        .map(csvCell)
        .join(','),
    )
  }
  return lines.join('\r\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
