import { useEffect, useState } from 'react'
import { addComment, errorMessage, getTicket } from '../api'
import type { Comment, Ticket, TicketStatus } from '../types'
import { STATUS_OPTIONS, priorityMeta, statusMeta } from '../types'

interface Props {
  ticket: Ticket
  apiKey: string
  onStatusChange: (id: Ticket['id'], status: TicketStatus) => Promise<void>
  onClose: (id: Ticket['id']) => Promise<void>
  onError: (message: string) => void
  onToast: (message: string) => void
}

function formatDate(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function TicketCard({
  ticket,
  apiKey,
  onStatusChange,
  onClose,
  onError,
  onToast,
}: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [detail, setDetail] = useState<Ticket | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailTick, setDetailTick] = useState(0)
  const [commentBody, setCommentBody] = useState('')
  const [internal, setInternal] = useState(false)
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setDetailLoading(true)
    setDetailError(null)
    getTicket(apiKey, ticket.id)
      .then((data) => {
        if (!cancelled) setDetail(data)
      })
      .catch((err) => {
        if (!cancelled) setDetailError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, ticket.id, apiKey, detailTick])

  const toggle = () => setOpen((v) => !v)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      toggle()
    }
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  const changeStatus = async (status: TicketStatus) => {
    if (status === ticket.status || busy) return
    setBusy(true)
    try {
      await onStatusChange(ticket.id, status)
    } finally {
      setBusy(false)
    }
  }

  const closeTicket = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onClose(ticket.id)
    } finally {
      setBusy(false)
    }
  }

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentBody.trim() || posting) return
    setPosting(true)
    try {
      await addComment(apiKey, ticket.id, { body: commentBody.trim(), internal })
      setCommentBody('')
      setInternal(false)
      setDetailTick((t) => t + 1)
      onToast('Comment added')
    } catch (err) {
      onError(errorMessage(err))
    } finally {
      setPosting(false)
    }
  }

  const comments: Comment[] = detail?.comments ?? []
  const description = detail?.description?.trim()
  const statusMetaValue = statusMeta(ticket.status)
  const priorityMetaValue = priorityMeta(ticket.priority)

  return (
    <article
      tabIndex={0}
      role="button"
      aria-expanded={open}
      onClick={toggle}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer rounded-lg border bg-white p-4 shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 ${
        open ? 'border-blue-400' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${priorityMetaValue.badge}`}>
              {priorityMetaValue.label}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusMetaValue.badge}`}>
              {statusMetaValue.label}
            </span>
            <span className="text-xs text-slate-400">#{ticket.id}</span>
          </div>
          <h3 className="mt-1.5 truncate text-sm font-semibold text-slate-900">{ticket.subject}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Customer {ticket.customer_id ?? '—'}
            {ticket.created_at ? ` · ${formatDate(ticket.created_at)}` : ''}
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          onClick={stop}
          onKeyDown={stop}
        >
          <select
            aria-label={`Change status for ticket ${ticket.id}`}
            value={ticket.status}
            disabled={busy}
            onChange={(e) => changeStatus(e.target.value as TicketStatus)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-60"
          >
            {!(STATUS_OPTIONS as string[]).includes(ticket.status) && (
              <option value={ticket.status}>{statusMetaValue.label}</option>
            )}
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {statusMeta(s).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggle}
            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {open ? 'Hide' : 'View'}
          </button>

          {ticket.status !== 'closed' && (
            <button
              type="button"
              onClick={closeTicket}
              disabled={busy}
              className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {busy ? 'Closing...' : 'Close'}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-slate-100 pt-4" onClick={stop} onKeyDown={stop}>
          {detailLoading && !detail ? (
            <div className="space-y-2">
              <div className="h-3 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
            </div>
          ) : detailError ? (
            <p className="text-sm text-red-600">{detailError}</p>
          ) : (
            <>
              <p className="whitespace-pre-wrap text-sm text-slate-700">
                {description || 'No description provided.'}
              </p>

              <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Comments ({comments.length})
              </h4>
              {comments.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No comments yet.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {comments.map((c) => (
                    <li
                      key={c.id}
                      className={`rounded-md px-3 py-2 text-sm ${
                        c.internal ? 'bg-yellow-50 text-yellow-900' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {c.user?.name && <span className="font-medium">{c.user.name}</span>}
                        {c.created_at && <span>{formatDate(c.created_at)}</span>}
                        {c.internal && (
                          <span className="rounded-full bg-yellow-100 px-2 py-0.5 font-semibold text-yellow-800">
                            Internal
                          </span>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={submitComment} className="mt-4 space-y-2">
                <label htmlFor={`comment-${ticket.id}`} className="sr-only">
                  Add comment
                </label>
                <textarea
                  id={`comment-${ticket.id}`}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  rows={2}
                  placeholder="Write a comment..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={internal}
                      onChange={(e) => setInternal(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Internal
                  </label>
                  <button
                    type="submit"
                    disabled={posting || !commentBody.trim()}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {posting && (
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    )}
                    {posting ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </article>
  )
}
