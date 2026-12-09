import { useEffect, useState } from 'react'
import { errorMessage, listAllTickets } from '../api'
import { downloadCsv, reportTicketsToCsv } from '../lib/csv'
import { buildDailyReport, formatMinutes, localDateKey, type DailyReport } from '../lib/shift'
import { STATUS_OPTIONS, statusMeta } from '../types'

interface Props {
  open: boolean
  apiKey: string
  checkedInAt: string
  onClose: () => void
  onSave: (report: DailyReport) => void
}

interface State {
  loading: boolean
  error: string | null
  report: DailyReport | null
}

export function CheckoutModal({ open, apiKey, checkedInAt, onClose, onSave }: Props) {
  const [state, setState] = useState<State>({ loading: false, error: null, report: null })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setState({ loading: true, error: null, report: null })
    const today = localDateKey(new Date())
    listAllTickets(
      apiKey,
      { page: 1, perPage: 100, status: '', priority: '', search: '', from: today, to: today },
      10,
    )
      .then((tickets) => {
        if (!cancelled) {
          setState({ loading: false, error: null, report: buildDailyReport(tickets, checkedInAt) })
        }
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: errorMessage(err), report: null })
      })
    return () => {
      cancelled = true
    }
  }, [open, apiKey, checkedInAt, tick])

  useEffect(() => {
    if (!open) setState({ loading: false, error: null, report: null })
  }, [open])

  if (!open) return null

  const { report, loading, error } = state

  const timeOf = (value: string) => {
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 id="checkout-title" className="text-lg font-semibold text-slate-900">
              Check out — daily report
            </h2>
            {report && (
              <p className="mt-0.5 text-sm text-slate-600">
                {report.date} · {timeOf(report.checkedInAt)} → {timeOf(report.checkedOutAt)} · shift{' '}
                {formatMinutes(report.shiftMinutes)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md px-2 py-1 text-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ×
          </button>
        </div>

        <div className="min-h-40 flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setTick((t) => t + 1)}
                className="mt-3 rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          ) : report ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <p className="text-xs text-slate-500">Created today</p>
                  <p className="text-xl font-semibold tabular-nums text-slate-900">{report.total}</p>
                </div>
                {STATUS_OPTIONS.map((status) => (
                  <div key={status} className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-xs text-slate-500">{statusMeta(status).label}</p>
                    <p
                      className={`text-xl font-semibold tabular-nums ${
                        status === 'resolved' ? 'text-teal-700' : 'text-slate-900'
                      }`}
                    >
                      {report.counts[status]}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
                    Average handling time
                  </p>
                  <p className="text-2xl font-semibold text-teal-900">
                    {formatMinutes(report.averageMinutes)}
                  </p>
                </div>
                <p className="max-w-xs text-xs text-teal-800">
                  Average created → last update for {report.resolved} resolved/closed ticket
                  {report.resolved === 1 ? '' : 's'} created today.
                </p>
              </div>

              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Today's tickets ({report.tickets.length})
              </h3>
              {report.tickets.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No tickets created today.</p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {report.tickets.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">{row.subject}</p>
                        <p className="text-xs text-slate-500">
                          #{row.id} · {statusMeta(row.status).label} · {row.priority}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-slate-600">
                        {row.durationMinutes === null ? '—' : formatMinutes(row.durationMinutes)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          {report && (
            <button
              type="button"
              onClick={() => downloadCsv(`daily-report-${report.date}.csv`, reportTicketsToCsv(report))}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Download CSV
            </button>
          )}
          <button
            type="button"
            disabled={!report}
            onClick={() => report && onSave(report)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save report &amp; check out
          </button>
        </div>
      </div>
    </div>
  )
}
