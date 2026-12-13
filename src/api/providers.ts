// Providers (UC-A08 suspend, UC-A09 reinstate, UC-A10 remove)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, logActivity, providers } from './mock/db'
import type { ProviderDetail, ProviderStatus, ProviderSummary } from './types'

// GET /api/admin/providers -> ProviderSummary[]
export async function listProviders(): Promise<ProviderSummary[]> {
  if (USE_MOCK) {
    await delay()
    return clone(providers).map(({ id, name, city, categories, status, rating, completedJobs, warnings, warningLimit }) => ({ id, name, city, categories, status, rating, completedJobs, warnings, warningLimit }))
  }
  return (await http.get<ProviderSummary[]>('/admin/providers')).data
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
