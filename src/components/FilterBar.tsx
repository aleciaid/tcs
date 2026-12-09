import { useEffect, useState } from 'react'
import type { Priority, TicketStatus } from '../types'
import type { TicketQuery } from '../api'
import { PERIOD_OPTIONS, type PeriodKey } from '../lib/period'
import { StatusSelect } from './StatusSelect'

interface Props {
  query: TicketQuery
  period: PeriodKey
  loading: boolean
  onChange: (patch: Partial<TicketQuery>) => void
  onPeriod: (period: PeriodKey) => void
  onRefresh: () => void
}

export function FilterBar({ query, period, loading, onChange, onPeriod, onRefresh }: Props) {
  const [search, setSearch] = useState(query.search)

  useEffect(() => {
    if (search === query.search) return
    const timer = setTimeout(() => onChange({ search, page: 1 }), 500)
    return () => clearTimeout(timer)
  }, [search, query.search, onChange])

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <StatusSelect active={query.status} onChange={(status) => onChange({ status, page: 1 })} />

      <select
        aria-label="Filter by priority"
        value={query.priority}
        onChange={(e) => onChange({ priority: e.target.value as Priority | '', page: 1 })}
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        <option value="">All priorities</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>

      <select
        aria-label="Filter by time period"
        value={period}
        onChange={(e) => onPeriod(e.target.value as PeriodKey)}
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        {PERIOD_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search tickets..."
        aria-label="Search tickets"
        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
      />

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <span className="hidden sm:inline">Per page</span>
        <select
          aria-label="Tickets per page"
          value={query.perPage}
          onChange={(e) => onChange({ perPage: Number(e.target.value), page: 1 })}
          className="rounded-md border border-slate-300 bg-white px-2 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 1 1-3-6.7" strokeLinecap="round" />
          <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Refresh
      </button>
    </div>
  )
}
