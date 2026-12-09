import type { TicketStatus } from '../types'
import { STATUS_OPTIONS, statusMeta } from '../types'
import { STATUS_COLORS } from '../lib/colors'

interface Props {
  counts: Record<TicketStatus, number> | null
  loading: boolean
  periodLabel: string
}

export function StatusChart({ counts, loading, periodLabel }: Props) {
  const total = counts ? STATUS_OPTIONS.reduce((sum, s) => sum + (counts[s] ?? 0), 0) : 0

  let cursor = 0
  const stops: string[] = []
  if (counts && total > 0) {
    for (const status of STATUS_OPTIONS) {
      const share = ((counts[status] ?? 0) / total) * 100
      stops.push(`${STATUS_COLORS[status]} ${cursor.toFixed(2)}% ${(cursor + share).toFixed(2)}%`)
      cursor += share
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="status-chart-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="status-chart-title" className="text-sm font-semibold text-slate-900">
          Tickets by status
        </h2>
        <span className="text-xs text-slate-500">{periodLabel}</span>
      </div>

      {!loading && total > 0 && counts && (
        <div className="mt-3">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            {STATUS_OPTIONS.map((status) => {
              const count = counts[status] ?? 0
              if (!count) return null
              return (
                <div
                  key={status}
                  style={{
                    width: `${(count / total) * 100}%`,
                    background: STATUS_COLORS[status],
                  }}
                />
              )
            })}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Share of tickets per status (0–100%)
          </p>
        </div>
      )}


      <div className="mt-3 flex flex-wrap items-center gap-6">
        {loading ? (
          <div className="h-32 w-32 shrink-0 animate-pulse rounded-full bg-slate-200" aria-hidden="true" />
        ) : total === 0 ? (
          <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs text-slate-500">
            No data
          </div>
        ) : (
          <div
            className="relative h-32 w-32 shrink-0 rounded-full"
            style={{ background: `conic-gradient(${stops.join(', ')})` }}
            role="img"
            aria-label={`Status distribution: ${STATUS_OPTIONS.map((s) => `${statusMeta(s).label} ${counts?.[s] ?? 0}`).join(', ')}`}
          >
            <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-white">
              <span className="text-xl font-semibold tabular-nums text-slate-900">{total}</span>
              <span className="text-[10px] uppercase tracking-wide text-slate-500">tickets</span>
            </div>
          </div>
        )}

        <ul className="min-w-0 flex-1 space-y-1.5">
          {STATUS_OPTIONS.map((status) => {
            const count = counts?.[status] ?? 0
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <li key={status} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: STATUS_COLORS[status] }}
                  aria-hidden="true"
                />
                <span className="flex-1 text-slate-700">{statusMeta(status).label}</span>
                {loading ? (
                  <span className="h-3.5 w-10 animate-pulse rounded bg-slate-200" aria-hidden="true" />
                ) : (
                  <span className="tabular-nums text-slate-900">
                    {count}
                    <span className="ml-1 text-xs text-slate-400">({pct}%)</span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

