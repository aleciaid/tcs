import { useState } from 'react'
import { createTicket, errorMessage } from '../api'
import type { CreateTicketInput } from '../api'
import type { Priority } from '../types'

interface Props {
  open: boolean
  apiKey: string
  onClose: () => void
  onCreated: () => void
}

export function CreateTicketModal({ open, apiKey, onClose, onCreated }: Props) {
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [customerId, setCustomerId] = useState('24')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || saving) return
    setSaving(true)
    setError(null)
    const input: CreateTicketInput = {
      subject: subject.trim(),
      description: description.trim(),
      priority,
      customer_id: customerId.trim() === '' ? 24 : Number(customerId),
    }
    if (Number.isNaN(input.customer_id as number)) {
      setError('Customer ID must be a number.')
      setSaving(false)
      return
    }
    try {
      await createTicket(apiKey, input)
      setSubject('')
      setDescription('')
      setPriority('medium')
      setCustomerId('24')
      onCreated()
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <form
        onSubmit={submit}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
        aria-labelledby="create-ticket-title"
      >
        <h2 id="create-ticket-title" className="text-lg font-semibold text-slate-900">
          Create ticket
        </h2>
        <p className="mt-1 text-sm text-slate-600">Log a new support request.</p>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="ticket-subject" className="block text-sm font-medium text-slate-700">
              Subject
            </label>
            <input
              id="ticket-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              placeholder="Short summary"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div>
            <label htmlFor="ticket-description" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="ticket-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="What is the issue?"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ticket-priority" className="block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="ticket-customer" className="block text-sm font-medium text-slate-700">
                Customer ID
              </label>
              <input
                id="ticket-customer"
                inputMode="numeric"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !subject.trim()}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            {saving ? 'Creating...' : 'Create ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}
