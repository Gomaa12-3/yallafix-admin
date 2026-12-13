// Customer reports (UC-A19, UC-A20, UC-A23) and provider fault claims (UC-A26)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, ago, clone, faultClaims, logActivity, providers, reports } from './mock/db'
import type { AppliedAction, CustomerReport, FaultClaim, ReportFinding } from './types'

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

// POST /api/admin/reports/{id}/dismiss  { reason }   (UC-A20, needs the finding "noBreach")
export async function dismissReport(id: string, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = reports.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.finding?.result !== 'noBreach') throw new ApiError(409, 'no_finding', 'Record the finding first')
    found.status = 'dismissed'
    found.resolution = { at: ago(0), note: reason }
    logActivity('reports', 'reportDismissed', found.requestRef, reason, { name: 'reports', query: { tab: 'reports', id } })
    return
  }
  await http.post(`/admin/reports/${id}/dismiss`, { reason })
}

// POST /api/admin/reports/{id}/finding  { result: 'breach' | 'noBreach', note }   (UC-A19 step 3)
// Recorded before any outcome, so the decision is traceable. 409 "finding_exists" if already recorded.
export async function recordFinding(id: string, result: ReportFinding['result'], note: string): Promise<void> {
  if (USE_MOCK) {
    await delay(600)
    const found = reports.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.finding) throw new ApiError(409, 'finding_exists', 'Finding exists')
    found.finding = { result, note, at: ago(0), by: ADMIN_NAME }
    logActivity('reports', 'findingRecorded', found.requestRef, note, { name: 'reports', query: { tab: 'reports', id } })
    return
  }
  await http.post(`/admin/reports/${id}/finding`, { result, note })
}

// POST /api/admin/reports/{id}/actions  { actions: [{ action, reason }] }   (UC-A23)
// Needs the finding "breach". Each action has its own reason, shown to the provider.
// The server applies each action; a warning counts toward PRM-06 and may suspend automatically.
export async function takeAction(id: string, actions: AppliedAction[]): Promise<void> {
  if (USE_MOCK) {
    await delay(800)
    const found = reports.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.finding?.result !== 'breach') throw new ApiError(409, 'no_breach_finding', 'Breach not confirmed')
    const chosen = actions.map((a) => a.action)
    const provider = providers.find((item) => item.id === found.providerId)
    if (provider) {
      if (chosen.includes('warning')) provider.warnings += 1
      if (chosen.includes('remove')) provider.status = 'removed'
      else if (chosen.includes('suspend') || provider.warnings >= provider.warningLimit) provider.status = 'suspended'
    }
    found.status = 'actionTaken'
    found.resolution = { at: ago(0), note: found.finding.note, actions }
    logActivity('reports', 'reportActionTaken', `${found.providerName} · ${found.requestRef}`, actions.map((a) => `${a.action}: ${a.reason}`).join(' | '), { name: 'reports', query: { tab: 'reports', id } })
    return
  }
  await http.post(`/admin/reports/${id}/actions`, { actions })
}

// POST /api/admin/fault-claims/{id}/decision  { atFault: boolean, reason }
export async function decideFaultClaim(id: string, atFault: boolean, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = faultClaims.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = atFault ? 'atFault' : 'notAtFault'
    found.resolution = { at: ago(0), note: reason }
    logActivity('reports', 'claimDecided', found.requestRef, reason, { name: 'reports', query: { tab: 'claims', id } })
    return
  }
  await http.post(`/admin/fault-claims/${id}/decision`, { atFault, reason })
}
