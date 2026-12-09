import { useEffect, useState } from 'react'

interface Props {
  open: boolean
  initial: string
  required: boolean
  onSave: (key: string) => void
  onClose: () => void
}

export function ApiKeyModal({ open, initial, required, onSave, onClose }: Props) {
  const [value, setValue] = useState(initial)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (open) {
      setValue(initial)
      setTouched(false)
    }
  }, [open, initial])

  if (!open) return null

  const invalid = touched && !value.trim()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!value.trim()) return
    onSave(value.trim())
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
        aria-labelledby="api-key-title"
      >
        <h2 id="api-key-title" className="text-lg font-semibold text-slate-900">
          {required ? 'Connect your API key' : 'Update API key'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {required
            ? 'Enter your support API key to load tickets. It is stored only in this browser.'
            : 'Change the API key used for ticket requests.'}
        </p>

        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="api-key-input">
          API key
        </label>
        <input
          id="api-key-input"
          type="password"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your token"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        {invalid && <p className="mt-1 text-sm text-red-600">API key is required.</p>}

        <div className="mt-6 flex justify-end gap-2">
          {!required && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Save key
          </button>
        </div>
      </form>
    </div>
  )
}
