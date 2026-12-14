// Disputes the admin decides:
// - "Customer not here" appeals (OI-21): the customer asks an admin to check a no-show within 48 hours.
// - Warranty refusals (OI-16): the provider refused to fix work under warranty.
// The server applies every effect (charges, warnings, refunds, notifications); the app only sends the decision.
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, ago, clone, customers, logActivity, noShowAppeals, providers, requests, warrantyClaims } from './mock/db'
import type { Dispute, NoShowAppeal, WarrantyClaim } from './types'

// GET /api/admin/disputes -> (NoShowAppeal | WarrantyClaim)[]   open ones first, oldest first
export async function listDisputes(): Promise<Dispute[]> {
  if (USE_MOCK) {
    await delay()
    return clone<Dispute[]>([...noShowAppeals, ...warrantyClaims])
  }
  return (await http.get<Dispute[]>('/admin/disputes')).data
}

export type AppealDecision = 'upheld' | 'overturned'

// POST /api/admin/no-show-appeals/{id}/decision  { result: 'upheld' | 'overturned', reason }
// upheld: the EGP 150 charge and the warning stay.
// overturned: the charge is removed (refunded if already paid) and the warning is removed.
// 409 "already_decided" if another admin decided first. The reason is shown to both sides.
export async function decideAppeal(id: string, result: AppealDecision, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = noShowAppeals.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'open') throw new ApiError(409, 'already_decided', 'Already decided')
    found.status = result
    found.decision = { result, reason, at: ago(0), by: ADMIN_NAME }
    const request = requests.find((r) => r.id === found.requestId)
    const customer = customers.find((c) => c.id === found.customerId)
    if (result === 'overturned') {
      found.customerWarnings = Math.max(0, found.customerWarnings - 1)
      if (request?.noShow) request.noShow.charge.status = found.charge.status === 'paid' ? 'refunded' : 'removed'
      if (request) request.payments.cancellationCharge = null
      if (customer) {
        customer.warnings = Math.max(0, customer.warnings - 1)
        customer.balances = customer.balances.filter((b) => b.requestId !== found.requestId)
        customer.outstandingBalance = customer.balances.reduce((sum, b) => sum + b.amount, 0)
        customer.history.push({ at: ago(0), text: `No-show on ${found.requestRef} overturned: charge and warning removed` })
      }
    } else if (customer) {
      customer.history.push({ at: ago(0), text: `No-show on ${found.requestRef} confirmed after review` })
    }
    request?.timeline.push({ at: ago(0), text: result === 'overturned' ? 'Platform Admin removed the no-show charge and warning' : 'Platform Admin confirmed the no-show', by: ADMIN_NAME })
    logActivity('disputes', result === 'overturned' ? 'appealOverturned' : 'appealUpheld', `${found.customerName} · ${found.requestRef}`, reason, { name: 'disputes', query: { tab: 'closed', id } })
    return
  }
  await http.post(`/admin/no-show-appeals/${id}/decision`, { result, reason })
}

export type WarrantyDecision = { result: 'repairOrdered'; reason: string; repairBy: string } | { result: 'refusalAccepted'; reason: string }

// POST /api/admin/warranty-claims/{id}/decision
//   { result: 'repairOrdered', reason, repairBy: 'yyyy-mm-dd' }  the provider must come back and fix it for free by that day
//   { result: 'refusalAccepted', reason }                        the problem is not covered; the customer can book a new request
// 422 "invalid_date" if repairBy is missing or in the past. 409 "already_decided".
export async function decideWarranty(id: string, decision: WarrantyDecision): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = warrantyClaims.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'open') throw new ApiError(409, 'already_decided', 'Already decided')
    if (decision.result === 'repairOrdered') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (!decision.repairBy || new Date(`${decision.repairBy}T00:00:00`) < today) throw new ApiError(422, 'invalid_date', 'Invalid date', { repairBy: 'invalid_date' })
    }
    found.status = decision.result
    found.decision = { result: decision.result, reason: decision.reason, at: ago(0), by: ADMIN_NAME, repairBy: decision.result === 'repairOrdered' ? decision.repairBy : null }
    const provider = providers.find((p) => p.id === found.providerId)
    provider?.history.push({ at: ago(0), text: decision.result === 'repairOrdered' ? `Warranty repair ordered on ${found.requestRef} by ${decision.repairBy}` : `Warranty refusal on ${found.requestRef} accepted` })
    logActivity('disputes', decision.result === 'repairOrdered' ? 'warrantyRepairOrdered' : 'warrantyRefusalAccepted', `${found.providerName} · ${found.requestRef}`, decision.reason, { name: 'disputes', query: { tab: 'closed', id } })
    return
  }
  await http.post(`/admin/warranty-claims/${id}/decision`, decision)
}

export type { NoShowAppeal, WarrantyClaim }
