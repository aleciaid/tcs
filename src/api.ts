import type { Comment, Priority, Ticket, TicketStatus } from './types'
import { parseTicketPage, unwrapEntity, type ParsedTicketPage } from './lib/parse'

export const API_BASE = import.meta.env.VITE_API_BASE ?? 'https://app.andisusanto.my.id/api/v1'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'Something went wrong'
}

async function request<T>(key: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_BASE + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const text = await res.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }
  if (!res.ok) {
    const fromBody =
      body && typeof body === 'object'
        ? ((body as { message?: string; error?: string }).message ??
          (body as { error?: string }).error)
        : undefined
    throw new ApiError(fromBody ?? `Request failed (${res.status})`, res.status)
  }
  return body as T
}

export interface TicketQuery {
  page: number
  perPage: number
  status: TicketStatus | ''
  priority: Priority | ''
  search: string
  from: string
  to: string
}

// Date filter param names are unverified against the live API; common pairs are sent
// so whichever the backend reads takes effect, and unknown params are ignored.
function applyFilters(params: URLSearchParams, q: TicketQuery): void {
  if (q.status) params.set('status', q.status)
  if (q.priority) params.set('priority', q.priority)
  if (q.search.trim()) params.set('search', q.search.trim())
  if (q.from) {
    params.set('from', q.from)
    params.set('created_from', q.from)
  }
  if (q.to) {
    params.set('to', q.to)
    params.set('created_to', q.to)
  }
}

export async function listTickets(key: string, q: TicketQuery): Promise<ParsedTicketPage> {
  const params = new URLSearchParams({ page: String(q.page), per_page: String(q.perPage) })
  applyFilters(params, q)

  const payload = await request<unknown>(key, `/tickets?${params.toString()}`)
  return parseTicketPage(payload, q.page, q.perPage)
}

export async function listAllTickets(key: string, q: TicketQuery, maxPages = 50): Promise<Ticket[]> {
  const first = await listTickets(key, { ...q, page: 1, perPage: 100 })
  const items = [...first.items]
  const pages = Math.min(first.lastPage, maxPages)
  for (let page = 2; page <= pages; page++) {
    const next = await listTickets(key, { ...q, page, perPage: 100 })
    items.push(...next.items)
  }
  return items
}

export async function getTicket(key: string, id: number | string): Promise<Ticket> {
  const payload = await request<unknown>(key, `/tickets/${id}`)
  return unwrapEntity(payload) as unknown as Ticket
}

export async function getCounts(
  key: string,
  from = '',
  to = '',
): Promise<Record<'all' | TicketStatus, number>> {
  const statuses: TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed']
  const count = async (status?: TicketStatus) => {
    try {
      const page = await listTickets(key, {
        page: 1,
        perPage: 1,
        status: status ?? '',
        priority: '',
        search: '',
        from,
        to,
      })
      return page.total
    } catch {
      return 0
    }
  }
  const [all, ...byStatus] = await Promise.all([count(), ...statuses.map((s) => count(s))])
  const result = { all, open: 0, in_progress: 0, resolved: 0, closed: 0 }
  statuses.forEach((s, i) => {
    result[s] = byStatus[i]
  })
  return result
}

export interface CreateTicketInput {
  subject: string
  description: string
  priority: Priority
  customer_id: number | string
}

export async function createTicket(key: string, input: CreateTicketInput): Promise<Ticket> {
  const payload = await request<unknown>(key, '/tickets', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return unwrapEntity(payload) as unknown as Ticket
}

export async function updateTicket(
  key: string,
  id: number | string,
  input: Partial<Pick<Ticket, 'status' | 'notes'>>,
): Promise<void> {
  await request<unknown>(key, `/tickets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export async function addComment(
  key: string,
  id: number | string,
  input: { body: string; internal: boolean },
): Promise<Comment> {
  const payload = await request<unknown>(key, `/tickets/${id}/comments`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return unwrapEntity(payload) as unknown as Comment
}

export { errorMessage }
