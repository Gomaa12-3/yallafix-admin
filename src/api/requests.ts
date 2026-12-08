// Requests: quality control (UC-A16), chat (UC-A17), proof of work (UC-A18)
// The admin can't change a request's status or cancel it (POL-NEU-02).
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, ago, clone, requests } from './mock/db'
import type { RequestDetail, RequestSummary } from './types'

// GET /api/admin/requests -> RequestSummary[]
export async function listRequests(): Promise<RequestSummary[]> {
  if (USE_MOCK) {
    await delay()
    return clone(requests).map(({ id, ref, category, customerName, providerName, status, createdAt, deadlineAt, needsProof, reviewed, flags }) => ({ id, ref, category, customerName, providerName, status, createdAt, deadlineAt, needsProof, reviewed, flags }))
  }
  return (await http.get<RequestSummary[]>('/admin/requests')).data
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

// POST /api/admin/requests/{id}/proof-of-work  { result, note }  (can't be edited after saving)
export async function recordProofOfWork(id: string, result: 'verified' | 'discrepancy', note: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = requests.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.proofOfWork) throw new ApiError(409, 'already_recorded', 'Already recorded')
    found.proofOfWork = { result, note, recordedAt: ago(0), recordedBy: ADMIN_NAME }
    found.needsProof = false
    return
  }
  await http.post(`/admin/requests/${id}/proof-of-work`, { result, note })
}

// POST /api/admin/requests/{id}/reviewed  { finding }
export async function markReviewed(id: string, finding: string): Promise<void> {
  if (USE_MOCK) {
    await delay(500)
    const found = requests.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.reviewed = true
    found.timeline.push({ at: ago(0), text: finding ? `Checked by admin: ${finding}` : 'Checked by admin', by: ADMIN_NAME })
    return
  }
  await http.post(`/admin/requests/${id}/reviewed`, { finding })
}
