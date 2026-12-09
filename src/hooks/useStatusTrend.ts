import { useEffect, useState } from 'react'
import { errorMessage, listAllTickets, type TicketQuery } from '../api'
import { buildTrend, type TrendData } from '../lib/trend'

interface State {
  data: TrendData | null
  loading: boolean
  error: string | null
}

const EMPTY: State = { data: null, loading: false, error: null }

export function useStatusTrend(apiKey: string, query: TicketQuery, tick: number) {
  const [state, setState] = useState<State>(EMPTY)

  useEffect(() => {
    if (!apiKey) {
      setState(EMPTY)
      return
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    listAllTickets(
      apiKey,
      {
        page: 1,
        perPage: 100,
        status: '',
        priority: query.priority,
        search: query.search,
        from: query.from,
        to: query.to,
      },
      10,
    )
      .then((tickets) => {
        if (!cancelled) {
          setState({ data: buildTrend(tickets, query.from, query.to), loading: false, error: null })
        }
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: errorMessage(err) }))
      })
    return () => {
      cancelled = true
    }
  }, [apiKey, query.from, query.to, query.priority, query.search, tick])

  return state
}
