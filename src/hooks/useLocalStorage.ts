import { useCallback, useEffect, useState } from 'react'

export function useLocalStorage(key: string, initial: string) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored === null ? initial : stored
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // storage unavailable (private mode); key stays in memory for this session
    }
  }, [key, value])

  const clear = useCallback(() => setValue(''), [])
  return [value, setValue, clear] as const
}
