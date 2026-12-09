import { useCallback, useEffect, useState } from 'react'
import type { SavedReport } from '../lib/shift'

const KEY = 'shift_reports'

function load(): SavedReport[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as SavedReport[]) : []
  } catch {
    return []
  }
}

export function useSavedReports() {
  const [reports, setReports] = useState<SavedReport[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(reports))
    } catch {
      // storage full/unavailable; reports stay in memory for this session
    }
  }, [reports])

  const add = useCallback((report: Omit<SavedReport, 'id' | 'savedAt'>) => {
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}`
    const saved: SavedReport = { ...report, id, savedAt: new Date().toISOString() }
    setReports((prev) => [saved, ...prev])
  }, [])

  const remove = useCallback((id: string) => {
    setReports((prev) => prev.filter((report) => report.id !== id))
  }, [])

  return { reports, add, remove }
}
