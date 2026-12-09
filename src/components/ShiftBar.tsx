import { useEffect, useState } from 'react'
import { formatMinutes } from '../lib/shift'

interface Props {
  checkedInAt: string
  reportsCount: number
  onCheckIn: () => void
  onCheckOut: () => void
  onOpenReports: () => void
}

function timeOf(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function ShiftBar({ checkedInAt, reportsCount, onCheckIn, onCheckOut, onOpenReports }: Props) {
  const [, setNow] = useState(0)
  const checkedIn = Boolean(checkedInAt)

  useEffect(() => {
    if (!checkedIn) return
    const timer = window.setInterval(() => setNow((t) => t + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [checkedIn])

  const shiftMinutes = checkedIn
    ? Math.max(0, Math.round((Date.now() - new Date(checkedInAt).getTime()) / 60_000))
    : null

  return (
    <section
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
      aria-label="Shift"
    >
      <div className="flex items-center gap-2 text-sm">
        <span
          className={`h-2.5 w-2.5 rounded-full ${checkedIn ? 'bg-green-500' : 'bg-slate-300'}`}
          aria-hidden="true"
        />
        {checkedIn ? (
          <span className="text-slate-700">
            Checked in at <span className="font-semibold">{timeOf(checkedInAt)}</span>
            <span className="ml-2 text-xs text-slate-500">
              ({formatMinutes(shiftMinutes)} so far)
            </span>
          </span>
        ) : (
          <span className="text-slate-600">Not checked in</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenReports}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reports{reportsCount > 0 ? ` (${reportsCount})` : ''}
        </button>
        {checkedIn ? (
          <button
            type="button"
            onClick={onCheckOut}
            className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
          >
            Check out
          </button>
        ) : (
          <button
            type="button"
            onClick={onCheckIn}
            className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
          >
            Check in
          </button>
        )}
      </div>
    </section>
  )
}
