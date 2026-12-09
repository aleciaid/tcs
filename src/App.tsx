import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, getCounts, listAllTickets, updateTicket } from './api'
import type { TicketQuery } from './api'
import { ApiKeyModal } from './components/ApiKeyModal'
import { CheckoutModal } from './components/CheckoutModal'
import { CreateTicketModal } from './components/CreateTicketModal'
import { FilterBar } from './components/FilterBar'
import { Pagination } from './components/Pagination'
import { ReportsModal } from './components/ReportsModal'
import { ShiftBar } from './components/ShiftBar'
import { StatusChart } from './components/StatusChart'
import { StatusSummary } from './components/StatusSummary'
import { StatusTrend } from './components/StatusTrend'
import { TicketList } from './components/TicketList'
import { ToastStack, type ToastMessage } from './components/Toast'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useSavedReports } from './hooks/useSavedReports'
import { useTickets } from './hooks/useTickets'
import { downloadCsv, ticketsToCsv } from './lib/csv'
import { periodLabel, periodRange, type PeriodKey } from './lib/period'
import type { DailyReport } from './lib/shift'
import type { StatusCounts, TicketStatus } from './types'
import { STATUS_META } from './types'

export default function App() {
  const [apiKey, setApiKey] = useLocalStorage('api_key', '')
  const [checkedInAt, setCheckedInAt, clearCheckedInAt] = useLocalStorage('shift_checked_in_at', '')
  const { reports, add: addReport, remove: removeReport } = useSavedReports()
  const [keyModalOpen, setKeyModalOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [reportsOpen, setReportsOpen] = useState(false)
  const [period, setPeriod] = useState<PeriodKey>('all')
  const [exporting, setExporting] = useState(false)
  const [query, setQuery] = useState<TicketQuery>({
    page: 1,
    perPage: 10,
    status: '',
    priority: '',
    search: '',
    from: '',
    to: '',
  })

  const [counts, setCounts] = useState<StatusCounts | null>(null)
  const [countsTick, setCountsTick] = useState(0)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastId = useRef(0)

  const addToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = ++toastId.current
    setToasts((prev) => [...prev, { id, kind, text }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const { data, loading, error, reload } = useTickets(apiKey, query)

  const refreshAll = useCallback(() => {
    reload()
    setCountsTick((t) => t + 1)
  }, [reload])

  useEffect(() => {
    if (!apiKey) {
      setCounts(null)
      return
    }
    let cancelled = false
    getCounts(apiKey, query.from, query.to)
      .then((c) => {
        if (!cancelled) setCounts(c)
      })
      .catch(() => {
        // counts are supplementary; list errors surface separately
      })
    return () => {
      cancelled = true
    }
  }, [apiKey, countsTick, query.from, query.to])

  const patchQuery = useCallback((patch: Partial<TicketQuery>) => {
    setQuery((q) => ({ ...q, ...patch }))
  }, [])

  const changePeriod = useCallback(
    (key: PeriodKey) => {
      setPeriod(key)
      const range = periodRange(key)
      patchQuery({ from: range.from, to: range.to, page: 1 })
    },
    [patchQuery],
  )

  const exportExcel = useCallback(async () => {
    if (!apiKey || exporting) return
    setExporting(true)
    try {
      const tickets = await listAllTickets(apiKey, query)
      if (tickets.length === 0) {
        addToast('error', 'No tickets to export for these filters')
        return
      }
      const stamp = new Date().toISOString().slice(0, 10)
      downloadCsv(`tickets-${stamp}.csv`, ticketsToCsv(tickets))
      addToast('success', `Exported ${tickets.length} tickets`)
    } catch (err) {
      addToast('error', errorMessage(err))
    } finally {
      setExporting(false)
    }
  }, [apiKey, exporting, query, addToast])

  const changeStatus = useCallback(
    async (id: number | string, status: TicketStatus) => {
      try {
        await updateTicket(apiKey, id, { status })
        addToast('success', `Ticket marked ${STATUS_META[status].label.toLowerCase()}`)
        refreshAll()
      } catch (err) {
        addToast('error', errorMessage(err))
      }
    },
    [apiKey, addToast, refreshAll],
  )

  const closeTicket = useCallback(
    async (id: number | string) => {
      try {
        await updateTicket(apiKey, id, { status: 'closed', notes: 'Ticket closed' })
        addToast('success', 'Ticket closed')
        refreshAll()
      } catch (err) {
        addToast('error', errorMessage(err))
      }
    },
    [apiKey, addToast, refreshAll],
  )

  const handleCreated = useCallback(() => {
    addToast('success', 'Ticket created')
    refreshAll()
  }, [addToast, refreshAll])

  const saveKey = useCallback(
    (key: string) => {
      setApiKey(key)
      addToast('success', 'API key saved')
    },
    [setApiKey, addToast],
  )

  const checkIn = useCallback(() => {
    setCheckedInAt(new Date().toISOString())
    addToast('success', 'Checked in')
  }, [setCheckedInAt, addToast])

  const saveShiftReport = useCallback(
    (report: DailyReport) => {
      addReport(report)
      clearCheckedInAt()
      setCheckoutOpen(false)
      addToast('success', 'Shift report saved')
    },
    [addReport, clearCheckedInAt, addToast],
  )

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-base font-semibold text-slate-900">Ticketing Dashboard</h1>
            <p className="text-xs text-slate-500">Support ticket queue</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportExcel}
              disabled={!apiKey || exporting}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exporting && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-400/40 border-t-slate-600" />
              )}
              {exporting ? 'Exporting...' : 'Export Excel'}
            </button>
            <button
              type="button"
              onClick={() => setKeyModalOpen(true)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              API key
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              disabled={!apiKey}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              + Create Ticket
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-3 px-4 py-4 pb-24">
        {apiKey && (
          <ShiftBar
            checkedInAt={checkedInAt}
            reportsCount={reports.length}
            onCheckIn={checkIn}
            onCheckOut={() => setCheckoutOpen(true)}
            onOpenReports={() => setReportsOpen(true)}
          />
        )}

        <StatusSummary
          counts={counts}
          loading={!!apiKey && counts === null}
          active={query.status}
          onSelect={(status) => patchQuery({ status, page: 1 })}
        />

        <StatusChart
          counts={counts ? { open: counts.open, in_progress: counts.in_progress, resolved: counts.resolved, closed: counts.closed } : null}
          loading={!!apiKey && counts === null}
          periodLabel={periodLabel(period)}
        />

        {apiKey && <StatusTrend apiKey={apiKey} query={query} tick={countsTick} />}

        <FilterBar
          query={query}
          period={period}
          loading={loading}
          onChange={patchQuery}
          onPeriod={changePeriod}
          onRefresh={refreshAll}
        />

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span className="flex-1">{error}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setKeyModalOpen(true)}
                className="rounded-md border border-red-300 px-3 py-1.5 font-medium text-red-700 hover:bg-red-100"
              >
                API key
              </button>
              <button
                type="button"
                onClick={refreshAll}
                className="rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <TicketList
          tickets={data.items}
          loading={loading}
          apiKey={apiKey}
          onStatusChange={changeStatus}
          onClose={closeTicket}
          onError={(message) => addToast('error', message)}
          onToast={(message) => addToast('success', message)}
        />

        {apiKey && data.total > 0 && (
          <Pagination
            page={data.page}
            lastPage={data.lastPage}
            total={data.total}
            disabled={loading}
            onPage={(page) => patchQuery({ page })}
          />
        )}
      </main>

      <ApiKeyModal
        open={!apiKey || keyModalOpen}
        initial={apiKey}
        required={!apiKey}
        onSave={saveKey}
        onClose={() => setKeyModalOpen(false)}
      />

      <CreateTicketModal
        open={createOpen}
        apiKey={apiKey}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <CheckoutModal
        open={checkoutOpen}
        apiKey={apiKey}
        checkedInAt={checkedInAt}
        onClose={() => setCheckoutOpen(false)}
        onSave={saveShiftReport}
      />

      <ReportsModal
        open={reportsOpen}
        reports={reports}
        onClose={() => setReportsOpen(false)}
        onDelete={removeReport}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
