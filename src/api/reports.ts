// Customer reports (UC-A19, UC-A20, UC-A23) and provider fault claims (UC-A26)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, faultClaims, providers, reports } from './mock/db'
import type { CustomerReport, FaultClaim, ReportAction } from './types'

// GET /api/admin/reports -> CustomerReport[]
export async function listReports(): Promise<CustomerReport[]> {
  if (USE_MOCK) {
    await delay()
    return clone(reports)
  }
  return (await http.get<CustomerReport[]>('/admin/reports')).data
}

// GET /api/admin/fault-claims -> FaultClaim[]
export async function listFaultClaims(): Promise<FaultClaim[]> {
  if (USE_MOCK) {
    await delay()
    return clone(faultClaims)
  }
  return (await http.get<FaultClaim[]>('/admin/fault-claims')).data
}

// POST /api/admin/reports/{id}/dismiss  { reason }
export async function dismissReport(id: string, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = reports.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = 'dismissed'
    found.resolution = { at: ago(0), note: reason }
    return
  }
  await http.post(`/admin/reports/${id}/dismiss`, { reason })
}

// POST /api/admin/reports/{id}/actions  { actions: [...], reason }
// The server applies each action; a warning counts toward PRM-06 and may suspend automatically.
export async function takeAction(id: string, actions: ReportAction[], reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(800)
    const found = reports.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    const provider = providers.find((item) => item.id === found.providerId)
    if (provider) {
      if (actions.includes('warning')) provider.warnings += 1
      if (actions.includes('remove')) provider.status = 'removed'
      else if (actions.includes('suspend') || provider.warnings >= provider.warningLimit) provider.status = 'suspended'
    }
    found.status = 'actionTaken'
    found.resolution = { at: ago(0), note: reason, actions }
    return
  }
  await http.post(`/admin/reports/${id}/actions`, { actions, reason })
}

// POST /api/admin/fault-claims/{id}/decision  { atFault: boolean, reason }
export async function decideFaultClaim(id: string, atFault: boolean, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = faultClaims.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = atFault ? 'atFault' : 'notAtFault'
    found.resolution = { at: ago(0), note: reason }
    return
  }
  await http.post(`/admin/fault-claims/${id}/decision`, { atFault, reason })
}
