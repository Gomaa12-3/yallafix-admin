// Provider applications (UC-A02 to UC-A07) and services added later (UC-A28)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { addedServices, applications, clone } from './mock/db'
import type { AddedService, ChangeItem, ProviderApplication } from './types'

// GET /api/admin/applications -> ProviderApplication[]
export async function listApplications(): Promise<ProviderApplication[]> {
  if (USE_MOCK) {
    await delay()
    return clone(applications)
  }
  return (await http.get<ProviderApplication[]>('/admin/applications')).data
}

// GET /api/admin/services/pending -> AddedService[]
export async function listAddedServices(): Promise<AddedService[]> {
  if (USE_MOCK) {
    await delay()
    return clone(addedServices)
  }
  return (await http.get<AddedService[]>('/admin/services/pending')).data
}

export type Decision = { decision: 'approve' } | { decision: 'reject'; reason: string } | { decision: 'changes'; items: ChangeItem[]; reason: string }

function removeFrom<T extends { id: string }>(list: T[], id: string) {
  const index = list.findIndex((item) => item.id === id)
  if (index === -1) throw new ApiError(404, 'not_found', 'Not found')
  list.splice(index, 1)
}

// POST /api/admin/applications/{id}/decision  { decision, reason?, items? }
export async function decideApplication(id: string, body: Decision): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    if (body.decision === 'changes') {
      const app = applications.find((item) => item.id === id)
      if (!app) throw new ApiError(404, 'not_found', 'Not found')
      app.status = 'changesRequested'
      return
    }
    removeFrom(applications, id)
    return
  }
  await http.post(`/admin/applications/${id}/decision`, body)
}

// POST /api/admin/services/{id}/decision  { decision, reason?, items? }
export async function decideAddedService(id: string, body: Decision): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    removeFrom(addedServices, id)
    return
  }
  await http.post(`/admin/services/${id}/decision`, body)
}
