// Providers (UC-A08 suspend, UC-A09 reinstate, UC-A10 remove)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, logActivity, providers } from './mock/db'
import type { ProviderDetail, ProviderStatus, ProviderSummary } from './types'
import { countBy, slicePage, type Page } from './paging'

export type ProviderSort = 'name' | 'rating' | 'jobs' | 'warnings'
export interface ProviderFilters {
  status: ProviderStatus | 'all'
  search: string // name, city or category
  sort: ProviderSort
  dir: 'asc' | 'desc'
}

// GET /api/admin/providers?status=&search=&sort=rating&dir=desc&cursor= -> { items, nextCursor, counts }
// Sorted by the server, so the order is right across all pages, not only the loaded ones
// counts = providers per status for the whole list (the tab numbers), ignoring search
export async function listProviders(filters: ProviderFilters, cursor: string | null): Promise<Page<ProviderSummary, ProviderStatus>> {
  if (USE_MOCK) {
    await delay()
    const q = filters.search.trim().toLowerCase()
    const matching = providers
      .filter((p) => filters.status === 'all' || p.status === filters.status)
      .filter((p) => !q || `${p.name} ${p.city} ${p.categories.join(' ')}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const by = { name: a.name.localeCompare(b.name), rating: a.rating - b.rating, jobs: a.completedJobs - b.completedJobs, warnings: a.warnings - b.warnings }[filters.sort]
        return (filters.dir === 'asc' ? by : -by) || a.name.localeCompare(b.name)
      })
      .map(({ id, name, city, categories, status, rating, completedJobs, warnings, warningLimit }) => ({ id, name, city, categories, status, rating, completedJobs, warnings, warningLimit }))
    return { ...slicePage(clone(matching), cursor), counts: countBy(providers, (p) => p.status) }
  }
  const params = { status: filters.status === 'all' ? undefined : filters.status, search: filters.search.trim() || undefined, sort: filters.sort, dir: filters.dir, cursor: cursor ?? undefined }
  return (await http.get<Page<ProviderSummary, ProviderStatus>>('/admin/providers', { params })).data
}

// GET /api/admin/providers/options -> { id, name }[]  (every provider, for filter menus)
export async function listProviderOptions(): Promise<{ id: string; name: string }[]> {
  if (USE_MOCK) {
    await delay(300)
    return providers.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }
  return (await http.get<{ id: string; name: string }[]>('/admin/providers/options')).data
}

// GET /api/admin/providers/{id} -> ProviderDetail
export async function getProvider(id: string): Promise<ProviderDetail> {
  if (USE_MOCK) {
    await delay()
    const found = providers.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    return clone(found)
  }
  return (await http.get<ProviderDetail>(`/admin/providers/${id}`)).data
}

// POST /api/admin/providers/{id}/status  { status: 'suspended' | 'active' | 'removed', reason }
export async function setProviderStatus(id: string, status: ProviderStatus, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = providers.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = status
    if (status !== 'active') found.openRequests = 0
    const label = status === 'active' ? 'Reinstated' : status === 'suspended' ? 'Suspended' : 'Removed'
    found.history.push({ at: ago(0), text: `${label}: ${reason}` })
    logActivity('providers', status === 'active' ? 'providerReinstated' : status === 'suspended' ? 'providerSuspended' : 'providerRemoved', found.name, reason, { name: 'providerDetail', params: { id } })
    return
  }
  await http.post(`/admin/providers/${id}/status`, { status, reason })
}
