import type { Comment, Ticket } from '../types'

export interface ParsedTicketPage {
  items: Ticket[]
  total: number
  lastPage: number
  page: number
}

export function parseTicketPage(
  payload: unknown,
  fallbackPage: number,
  perPage: number,
): ParsedTicketPage {
  const root = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>
  const meta = (root.meta && typeof root.meta === 'object' ? root.meta : {}) as Record<string, unknown>

  const items = (Array.isArray(root.data)
    ? root.data
    : Array.isArray(root.tickets)
      ? root.tickets
      : Array.isArray(payload)
        ? payload
        : []) as Ticket[]

  const total = Number(root.total ?? meta.total ?? items.length) || 0
  const lastPage =
    Number(root.last_page ?? meta.last_page) || Math.max(1, Math.ceil(total / perPage))
  const page = Number(root.current_page ?? meta.current_page ?? fallbackPage) || fallbackPage

  return { items, total, lastPage, page }
}

export function unwrapEntity(payload: unknown, comments?: unknown): Record<string, unknown> {
  let entity: Record<string, unknown> = (payload ?? {}) as Record<string, unknown>
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
      entity = obj.data as Record<string, unknown>
    } else if (obj.ticket && typeof obj.ticket === 'object') {
      entity = obj.ticket as Record<string, unknown>
    }
  }
  if (comments === undefined) {
    const root = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>
    if (!entity.comments && Array.isArray(root.comments)) {
      entity.comments = root.comments as Comment[]
    }
  }
  return entity
}
