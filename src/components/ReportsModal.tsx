import { downloadCsv, reportTicketsToCsv } from '../lib/csv'
import { formatMinutes, type SavedReport } from '../lib/shift'

interface Props {
  open: boolean
  reports: SavedReport[]
  onClose: () => void
  onDelete: (id: string) => void
}

function timeOf(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function ReportsModal({ open, reports, onClose, onDelete }: Props) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reports-title"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-5">
          <h2 id="reports-title" className="text-lg font-semibold text-slate-900">
            Saved shift reports
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md px-2 py-1 text-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500">
              No saved reports yet. Check out to generate and save today's report.
            </p>
          ) : (
            <ul className="space-y-2">
              {reports.map((report) => (
                <li key={report.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {report.date} · {timeOf(report.checkedInAt)} → {timeOf(report.checkedOutAt)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {report.total} created · {report.resolved} resolved · avg{' '}
                        {formatMinutes(report.averageMinutes)} · shift{' '}
                        {formatMinutes(report.shiftMinutes)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadCsv(
                            `daily-report-${report.date}.csv`,
                            reportTicketsToCsv(report),
                          )
                        }
                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Delete this saved report?')) onDelete(report.id)
                        }}
                        className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
