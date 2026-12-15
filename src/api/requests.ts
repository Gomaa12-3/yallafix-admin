// Requests: quality control (UC-A16), chat (UC-A17), proof of work (UC-A18)
// The admin can't change a request's status or cancel it (POL-NEU-02).
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, ago, clone, logActivity, requests } from './mock/db'
import type { RequestDetail, RequestSummary } from './types'

export interface RequestFilters {
  providerId: string // '' = all
  customer: string // part of the customer's name
  from: string // yyyy-mm-dd, '' = no start
  to: string // yyyy-mm-dd, '' = no end (inclusive)
}

// GET /api/admin/requests?provider=&customer=&from=&to= -> RequestSummary[]   (UC-A16 step 1)
// Dates are the day the request was created, in the admin's time zone.
export async function listRequests(filters: RequestFilters): Promise<RequestSummary[]> {
  if (USE_MOCK) {
    await delay()
    const customer = filters.customer.trim().toLowerCase()
    const fromTime = filters.from ? new Date(`${filters.from}T00:00:00`).getTime() : -Infinity
    const toTime = filters.to ? new Date(`${filters.to}T23:59:59`).getTime() : Infinity
    return clone(requests)
      .filter((r) => (!filters.providerId || r.providerId === filters.providerId) && (!customer || r.customerName.toLowerCase().includes(customer)) && new Date(r.createdAt).getTime() >= fromTime && new Date(r.createdAt).getTime() <= toTime)
      .map(({ id, ref, category, customerName, providerName, status, createdAt, deadlineAt, needsProof, reviewed, flags, endReason }) => ({ id, ref, category, customerName, providerName, status, createdAt, deadlineAt, needsProof, reviewed, flags, endReason }))
  }
  const params = { provider: filters.providerId || undefined, customer: filters.customer.trim() || undefined, from: filters.from || undefined, to: filters.to || undefined }
  return (await http.get<RequestSummary[]>('/admin/requests', { params })).data
}

// GET /api/admin/requests/{id} -> RequestDetail
export async function getRequest(id: string): Promise<RequestDetail> {
  if (USE_MOCK) {
    await delay()
    const found = requests.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    return clone(found)
  }
  return (await http.get<RequestDetail>(`/admin/requests/${id}`)).data
}

// POST /api/admin/requests/{id}/proof-of-work  { result, note, partial_payment }  (can't be edited after saving)
// partialPayment is sent only when the provider stopped the job In Progress (UC-A18 A4), otherwise null.
// 422 field "partialPayment": "too_high" when it is above stoppedWork.maxPartialPayment. The server pays it through UC-S07.
export async function recordProofOfWork(id: string, result: 'verified' | 'discrepancy', note: string, partialPayment: number | null = null): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = requests.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.proofOfWork) throw new ApiError(409, 'already_recorded', 'Already recorded')
    const paid = found.stoppedWork ? (partialPayment ?? 0) : null
    if (found.stoppedWork && paid !== null && (paid < 0 || paid > found.stoppedWork.maxPartialPayment)) throw new ApiError(422, 'invalid', 'Invalid', { partialPayment: 'too_high' })
    found.proofOfWork = { result, note, recordedAt: ago(0), recordedBy: ADMIN_NAME, partialPayment: paid }
    found.needsProof = false
    logActivity('requests', 'proofRecorded', found.ref, note || null, { name: 'requestDetail', params: { id } })
    return
  }
  await http.post(`/admin/requests/${id}/proof-of-work`, { result, note, partialPayment })
}

// POST /api/admin/requests/{id}/reviewed  { finding }
export async function markReviewed(id: string, finding: string): Promise<void> {
  if (USE_MOCK) {
    await delay(500)
    const found = requests.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.reviewed = true
    logActivity('requests', 'requestChecked', found.ref, finding || null, { name: 'requestDetail', params: { id } })
    found.timeline.push({ at: ago(0), text: finding ? `Checked by admin: ${finding}` : 'Checked by admin', by: ADMIN_NAME })
    return
  }
  await http.post(`/admin/requests/${id}/reviewed`, { finding })
}
