import type { TicketQuery } from '../api'
import { useStatusTrend } from '../hooks/useStatusTrend'
import { STATUS_COLORS } from '../lib/colors'
import { BUCKET_LABEL } from '../lib/trend'
import { STATUS_OPTIONS, statusMeta } from '../types'

interface Props {
  apiKey: string
  query: TicketQuery
  tick: number
}

export function StatusTrend({ apiKey, query, tick }: Props) {
  const { data, loading, error } = useStatusTrend(apiKey, query, tick)

  const maxTotal = data ? Math.max(1, ...data.buckets.map((b) => b.total)) : 1
  const hasData = data?.buckets.some((b) => b.total > 0) ?? false

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="status-trend-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="status-trend-title" className="text-sm font-semibold text-slate-900">
          Tickets over time
        </h2>
        {data && <span className="text-xs text-slate-500">Created date, {BUCKET_LABEL[data.size]}</span>}
      </div>

      <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
        {STATUS_OPTIONS.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: STATUS_COLORS[status] }}
              aria-hidden="true"
            />
            {statusMeta(status).label}
          </li>
        ))}
      </ul>

      {error ? (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      ) : loading && !data ? (
        <div className="mt-3 space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      ) : !hasData ? (
        <p className="mt-3 text-sm text-slate-500">No ticket activity in this period.</p>
      ) : (
        <div className={`mt-3 space-y-1.5 ${loading ? 'opacity-60' : ''}`}>
          {data?.buckets.map((bucket) => (
            <div key={bucket.key} className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 text-slate-500">{bucket.label}</span>
              <div className="flex h-4 flex-1 overflow-hidden rounded bg-slate-100">
                {STATUS_OPTIONS.map((status) => {
                  const count = bucket.counts[status]
                  if (!count) return null
                  return (
                    <div
                      key={status}
                      title={`${statusMeta(status).label}: ${count}`}
                      style={{
                        width: `${(count / maxTotal) * 100}%`,
                        background: STATUS_COLORS[status],
                      }}
                    />
                  )
                })}
              </div>
              <span className="w-8 shrink-0 text-right tabular-nums text-slate-700">
                {bucket.total}
              </span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-3 text-[11px] text-slate-400">
        Based on ticket created date; max 1,000 tickets per view.
      </p>
    </section>
  )
}
