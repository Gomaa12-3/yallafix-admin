// Provider applications (UC-A02 to UC-A07) and services added later (UC-A28)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, addedServices, ago, applications, clone, logActivity } from './mock/db'
import type { AddedService, ChangeItem, IdVerification, ProviderApplication } from './types'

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

// POST /api/admin/applications/{id}/id-verification  { result: 'verified' | 'refused', note }   (UC-A03)
// An application can only be approved after its ID is verified (409 "id_not_verified").
export async function verifyId(id: string, result: IdVerification['result'], note: string): Promise<void> {
  if (USE_MOCK) {
    await delay(600)
    const app = applications.find((item) => item.id === id)
    if (!app) throw new ApiError(404, 'not_found', 'Not found')
    app.idDocument.verification = { result, note, at: ago(0), by: ADMIN_NAME }
    logActivity('applications', result === 'verified' ? 'idVerified' : 'idRefused', app.providerName, note || null, { name: 'applications', query: { id } })
    return
  }
  await http.post(`/admin/applications/${id}/id-verification`, { result, note })
}

// POST /api/admin/applications/{id}/decision  { decision, reason?, items? }
export async function decideApplication(id: string, body: Decision): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    if (body.decision === 'approve') {
      const app = applications.find((item) => item.id === id)
      if (app?.idDocument.verification?.result !== 'verified') throw new ApiError(409, 'id_not_verified', 'ID not verified')
    }
    const app = applications.find((item) => item.id === id)
    if (!app) throw new ApiError(404, 'not_found', 'Not found')
    const action = body.decision === 'approve' ? 'applicationApproved' : body.decision === 'reject' ? 'applicationRejected' : 'applicationChanges'
    logActivity('applications', action, app.providerName, 'reason' in body ? body.reason : null, body.decision === 'changes' ? { name: 'applications', query: { id } } : null)
    if (body.decision === 'changes') {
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
    const service = addedServices.find((item) => item.id === id)
    if (service) {
      const action = body.decision === 'approve' ? 'serviceApproved' : body.decision === 'reject' ? 'serviceRejected' : 'serviceChanges'
      logActivity('applications', action, `${service.providerName} · ${service.category}`, 'reason' in body ? body.reason : null, null)
    }
    removeFrom(addedServices, id)
    return
  }
  await http.post(`/admin/services/${id}/decision`, body)
}
