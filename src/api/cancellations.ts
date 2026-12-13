// In-progress cancellation charges (UC-A27).
// The admin enters the charge after hearing both sides; the server checks it and creates the invoice.
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, ago, cancellations, clone, customers, logActivity } from './mock/db'
import type { InProgressCancellation } from './types'

// GET /api/admin/cancellation-charges -> InProgressCancellation[]
export async function listCancellations(): Promise<InProgressCancellation[]> {
  if (USE_MOCK) {
    await delay()
    return clone(cancellations)
  }
  return (await http.get<InProgressCancellation[]>('/admin/cancellation-charges')).data
}

// POST /api/admin/cancellation-charges/{id}/invoice  { amount, note }
// 422 code "invalid_amount" if the amount is negative or not a whole number;
// 409 code "already_invoiced" if someone else set it first.
export async function setCancellationCharge(id: string, amount: number, note: string): Promise<void> {
  if (USE_MOCK) {
    await delay(800)
    const found = cancellations.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'awaitingAdmin') throw new ApiError(409, 'already_invoiced', 'Already invoiced')
    if (!Number.isInteger(amount) || amount < 0) throw new ApiError(422, 'invalid_amount', 'Invalid amount', { amount: 'invalid_amount' })
    found.charge = { amount, note, invoicedAt: ago(0), by: ADMIN_NAME }
    // A zero charge has nothing to pay, so the case closes straight away
    found.status = amount === 0 ? 'paid' : 'invoiced'
    logActivity('cancellations', 'chargeInvoiced', found.requestRef, `EGP ${amount}: ${note}`, { name: 'cancellations', query: { id } })
    const owner = customers.find((c) => c.id === found.customerId)
    if (owner && amount > 0) owner.history.push({ at: ago(0), text: `Cancellation invoice sent for ${found.requestRef}` })
    return
  }
  await http.post(`/admin/cancellation-charges/${id}/invoice`, { amount, note })
}
