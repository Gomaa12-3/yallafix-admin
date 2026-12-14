// Quick search across requests, providers and customers (the Ctrl+K window)
import { http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { customers, providers, requests } from './mock/db'
import type { SearchResults } from './types'

const LIMIT = 5

// GET /api/admin/search?q=1042 -> SearchResults   (at most 5 of each kind; q of 2+ characters)
// Matches request numbers (with or without #), names, cities and categories.
export async function quickSearch(q: string): Promise<SearchResults> {
  if (USE_MOCK) {
    await delay(200)
    const term = q.trim().toLowerCase().replace(/^#/, '')
    const has = (...parts: string[]) => parts.some((part) => part.toLowerCase().includes(term))
    return {
      requests: requests
        .filter((r) => has(r.ref.replace('#', ''), r.customerName, r.providerName, r.category))
        // An exact request number first
        .sort((a, b) => Number(b.ref === `#${term}`) - Number(a.ref === `#${term}`))
        .slice(0, LIMIT)
        .map(({ id, ref, category, customerName, providerName, status }) => ({ id, ref, category, customerName, providerName, status })),
      providers: providers.filter((p) => has(p.name, p.city, ...p.categories)).slice(0, LIMIT).map(({ id, name, city, status }) => ({ id, name, city, status })),
      customers: customers.filter((c) => has(c.name, c.city)).slice(0, LIMIT).map(({ id, name, city, status }) => ({ id, name, city, status })),
    }
  }
  return (await http.get<SearchResults>('/admin/search', { params: { q: q.trim() } })).data
}
