import type { Ticket, TicketStatus } from '../types.ts'
import { STATUS_OPTIONS } from '../types.ts'

export type BucketSize = 'day' | 'week' | 'month'

export interface TrendBucket {
  key: string
  label: string
  counts: Record<TicketStatus, number>
  total: number
}

export interface TrendData {
  size: BucketSize
  buckets: TrendBucket[]
}

export const BUCKET_LABEL: Record<BucketSize, string> = {
  day: 'per day',
  week: 'per week',
  month: 'per month',
}

const DAY = 86_400_000

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function formatKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

function mondayOf(date: Date): Date {
  const offset = (date.getDay() + 6) % 7
  const start = startOfDay(date)
  start.setDate(start.getDate() - offset)
  return start
}

function bucketStart(date: Date, size: BucketSize): Date {
  if (size === 'day') return startOfDay(date)
  if (size === 'week') return mondayOf(date)
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function nextBucket(date: Date, size: BucketSize): Date {
  if (size === 'day') return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
  if (size === 'week') return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7)
  return new Date(date.getFullYear(), date.getMonth() + 1, 1)
}

function bucketLabel(date: Date, size: BucketSize): string {
  if (size === 'month') {
    return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function emptyCounts(): Record<TicketStatus, number> {
  return { open: 0, in_progress: 0, resolved: 0, closed: 0 }
}

function parseDay(value: string): Date | null {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : startOfDay(date)
}

export function buildTrend(
  tickets: Ticket[],
  from: string,
  to: string,
  now = new Date(),
): TrendData {
  const points = tickets
    .map((ticket) => ({
      status: ticket.status,
      date: ticket.created_at ? new Date(ticket.created_at) : null,
    }))
    .filter((p): p is { status: TicketStatus; date: Date } => {
      return p.date !== null && !Number.isNaN(p.date.getTime())
    })
    .map((p) => ({ status: p.status, date: startOfDay(p.date) }))

  const fallbackEnd = startOfDay(now)
  const fallbackStart = new Date(fallbackEnd)
  fallbackStart.setDate(fallbackStart.getDate() - 29)

  let start = from ? parseDay(from) : null
  let end = to ? parseDay(to) : null

  if (!start) {
    start = points.length
      ? new Date(Math.min(...points.map((p) => p.date.getTime())))
      : fallbackStart
  }
  if (!end) {
    end = points.length ? new Date(Math.max(...points.map((p) => p.date.getTime()))) : fallbackEnd
  }
  if (end < start) end = start

  const spanDays = Math.round((end.getTime() - start.getTime()) / DAY) + 1
  const size: BucketSize = spanDays <= 14 ? 'day' : spanDays <= 90 ? 'week' : 'month'

  const buckets: TrendBucket[] = []
  const byKey = new Map<string, TrendBucket>()
  let cursor = bucketStart(start, size)
  while (cursor <= end) {
    const bucket: TrendBucket = {
      key: formatKey(cursor),
      label: bucketLabel(cursor, size),
      counts: emptyCounts(),
      total: 0,
    }
    buckets.push(bucket)
    byKey.set(bucket.key, bucket)
    cursor = nextBucket(cursor, size)
  }

  for (const point of points) {
    if (point.date < start || point.date > end) continue
    const bucket = byKey.get(formatKey(bucketStart(point.date, size)))
    if (!bucket) continue
    if (!(STATUS_OPTIONS as string[]).includes(point.status)) continue
    bucket.counts[point.status] += 1
    bucket.total += 1
  }

  return { size, buckets: buckets.length > 18 ? buckets.slice(-18) : buckets }
}
