import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, listTickets, type TicketQuery } from '../api'
import type { ParsedTicketPage } from '../lib/parse'

interface State {
  data: ParsedTicketPage
  loading: boolean
  error: string | null
}

const EMPTY: ParsedTicketPage = { items: [], total: 0, lastPage: 1, page: 1 }

export function useTickets(apiKey: string, query: TicketQuery) {
  const [state, setState] = useState<State>({ data: EMPTY, loading: false, error: null })
  const [tick, setTick] = useState(0)
  const requestId = useRef(0)

  const reload = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    if (!apiKey) {
      setState({ data: EMPTY, loading: false, error: null })
      return
    }
    const id = ++requestId.current
    setState((s) => ({ ...s, loading: true, error: null }))
    listTickets(apiKey, query)
      .then((data) => {
        if (id === requestId.current) setState({ data, loading: false, error: null })
      })
      .catch((err) => {
        if (id === requestId.current)
          setState((s) => ({ ...s, loading: false, error: errorMessage(err) }))
      })
  }, [apiKey, query.page, query.perPage, query.status, query.priority, query.search, tick])

  return { ...state, reload }
}
