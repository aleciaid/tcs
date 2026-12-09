import assert from 'node:assert'
import { parseTicketPage, unwrapEntity } from '../src/lib/parse.ts'
import { priorityMeta, statusMeta } from '../src/types.ts'
import { periodRange } from '../src/lib/period.ts'
import { ticketsToCsv, reportTicketsToCsv } from '../src/lib/csv.ts'
import { buildTrend } from '../src/lib/trend.ts'
import { buildDailyReport, formatMinutes } from '../src/lib/shift.ts'


const laravel = {
  data: [{ id: 1, subject: 'A' }, { id: 2, subject: 'B' }],
  current_page: 2,
  last_page: 5,
  total: 47,
}
const page = parseTicketPage(laravel, 1, 10)
assert.equal(page.items.length, 2)
assert.equal(page.total, 47)
assert.equal(page.lastPage, 5)
assert.equal(page.page, 2)

const nested = { data: { items: [{ id: 9, subject: 'C' }] }, meta: { total: 21, last_page: 3, current_page: 2 } }
const page2 = parseTicketPage({ data: nested.data.items, meta: nested.meta }, 1, 10)
assert.equal(page2.items[0].id, 9)
assert.equal(page2.total, 21)
assert.equal(page2.lastPage, 3)
assert.equal(page2.page, 2)

const bare = parseTicketPage([{ id: 3, subject: 'D' }], 4, 10)
assert.equal(bare.items.length, 1)
assert.equal(bare.total, 1)
assert.equal(bare.lastPage, 1)
assert.equal(bare.page, 4)

const ticket = unwrapEntity({ data: { id: 7, subject: 'E', comments: [{ id: 1, body: 'hi' }] } })
assert.equal(ticket.id, 7)
assert.equal((ticket.comments).length, 1)

const ticket2 = unwrapEntity({ ticket: { id: 8, subject: 'F' }, comments: [{ id: 2, body: 'yo' }] })
assert.equal(ticket2.id, 8)
assert.equal((ticket2.comments).length, 1)

assert.equal(statusMeta('resolved').badge, 'bg-teal-100 text-teal-800')
assert.equal(statusMeta('Open').label, 'Open')
assert.equal(statusMeta('waiting_customer').label, 'Waiting customer')
assert.equal(statusMeta(undefined).label, 'Unknown')
assert.equal(statusMeta(3).label, '3')
assert.equal(priorityMeta('urgent').label, 'Urgent')
assert.equal(priorityMeta(null).label, 'Unknown')

assert.deepEqual(periodRange('7d', new Date(2026, 11, 9)), { from: '2026-12-03', to: '2026-12-09' })
assert.deepEqual(periodRange('today', new Date(2026, 0, 2)), { from: '2026-01-02', to: '2026-01-02' })
assert.deepEqual(periodRange('30d', new Date(2026, 11, 31)), { from: '2026-12-02', to: '2026-12-31' })
assert.deepEqual(periodRange('all'), { from: '', to: '' })

const csv = ticketsToCsv([
  {
    id: 1,
    subject: 'Hello, "world"',
    status: 'resolved',
    priority: 'high',
    customer_id: 24,
    created_at: '2026-12-09T00:00:00Z',
  },
])
assert.ok(csv.split('\r\n')[0].startsWith('ID,Subject,Status,Priority'))
assert.ok(csv.includes('"Hello, ""world"""'))
assert.ok(csv.includes('Resolved,High,24'))

const trendTickets = [
  { id: 1, subject: 'a', status: 'open', priority: 'low', created_at: '2026-12-01T10:00:00' },
  { id: 2, subject: 'b', status: 'resolved', priority: 'low', created_at: '2026-12-01T23:00:00' },
  { id: 3, subject: 'c', status: 'in_progress', priority: 'low', created_at: '2026-12-03T08:00:00' },
  { id: 4, subject: 'd', status: 'open', priority: 'low' },
  { id: 5, subject: 'e', status: 'weird', priority: 'low', created_at: '2026-12-02T08:00:00' },
]
const trend = buildTrend(trendTickets, '2026-12-01', '2026-12-03')
assert.equal(trend.size, 'day')
assert.equal(trend.buckets.length, 3)
assert.equal(trend.buckets[0].counts.open, 1)
assert.equal(trend.buckets[0].counts.resolved, 1)
assert.equal(trend.buckets[0].total, 2)
assert.equal(trend.buckets[1].total, 0)
assert.equal(trend.buckets[2].counts.in_progress, 1)

const wide = buildTrend(trendTickets, '2026-01-01', '2026-12-31')
assert.equal(wide.size, 'month')
assert.equal(wide.buckets.length, 12)
assert.equal(wide.buckets[11].counts.resolved, 1)
assert.equal(wide.buckets.reduce((sum, b) => sum + b.total, 0), 3)

const weekly = buildTrend(trendTickets, '2026-11-01', '2026-12-31')
assert.equal(weekly.size, 'week')
assert.ok(weekly.buckets.length >= 9)

const shiftTickets = [
  {
    id: 1,
    subject: 'x',
    status: 'resolved',
    priority: 'low',
    created_at: '2026-12-09T08:00:00',
    updated_at: '2026-12-09T09:00:00',
  },
  {
    id: 2,
    subject: 'y',
    status: 'closed',
    priority: 'high',
    created_at: '2026-12-09T10:00:00',
    updated_at: '2026-12-09T12:00:00',
  },
  { id: 3, subject: 'z', status: 'open', priority: 'low', created_at: '2026-12-09T11:00:00' },
  { id: 4, subject: 'old', status: 'open', priority: 'low', created_at: '2026-12-08T11:00:00' },
]
const report = buildDailyReport(
  shiftTickets,
  '2026-12-09T07:30:00',
  new Date('2026-12-09T17:00:00'),
)
assert.equal(report.total, 3)
assert.equal(report.counts.resolved, 1)
assert.equal(report.counts.closed, 1)
assert.equal(report.counts.open, 1)
assert.equal(report.resolved, 2)
assert.equal(report.averageMinutes, 90)
assert.equal(report.shiftMinutes, 570)
assert.equal(formatMinutes(90), '1h 30m')
assert.equal(formatMinutes(45), '45m')
assert.equal(formatMinutes(null), '—')
assert.ok(reportTicketsToCsv(report).includes('Duration (minutes)'))

console.log('parse checks passed')


