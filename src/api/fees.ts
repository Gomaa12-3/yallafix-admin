// Unpaid final fees (UC-A24). Amounts and cover come from the server.
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, logActivity, unpaidFees } from './mock/db'
import type { UnpaidFeeCase } from './types'

// GET /api/admin/unpaid-fees -> UnpaidFeeCase[]
export async function listUnpaidFees(): Promise<UnpaidFeeCase[]> {
  if (USE_MOCK) {
    await delay()
    return clone(unpaidFees)
  }
  return (await http.get<UnpaidFeeCase[]>('/admin/unpaid-fees')).data
}

export type FeeDecision = 'covered' | 'rejected' | 'paid'

// POST /api/admin/unpaid-fees/{id}/decision  { decision, reason }
export async function decideUnpaidFee(id: string, decision: FeeDecision, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = unpaidFees.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = decision
    if (decision === 'covered') {
      found.customerWarnings += 1
      // Mock only: the server works out the provider's share (fee + approved materials - PRM-07 commission)
      const share = found.amount - Math.round(found.amount * 0.1)
      found.payout = { share, coverPaid: found.coverAmount, rest: share - found.coverAmount, restStatus: 'waitingForCustomer', restSentAt: null }
    }
    found.resolution = { at: ago(0), note: reason }
    logActivity('fees', 'feeDecided', found.requestRef, reason, { name: 'unpaidFees', query: { id } })
    return
  }
  await http.post(`/admin/unpaid-fees/${id}/decision`, { decision, reason })
}
