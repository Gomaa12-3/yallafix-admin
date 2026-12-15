// Money that could not go out: payouts the gateway refused (UC-S07 A2) and refunds it refused (UC-S06 A2).
// Retrying sends a new attempt with a new idempotency key (a new settlements or payments row); old rows are never changed.
// The server decides the amounts; the app only asks to try again.
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { clone, logActivity, moneyProblems, providers } from './mock/db'
import type { MoneyProblem } from './types'

// GET /api/admin/money-problems -> (PayoutProblem | RefundProblem)[]   still failed first, oldest first
export async function listMoneyProblems(): Promise<MoneyProblem[]> {
  if (USE_MOCK) {
    await delay()
    const open = (m: MoneyProblem) => (m.status === 'failed' || m.status === 'refused' ? 0 : 1)
    return clone(moneyProblems).sort((a, b) => open(a) - open(b) || a.failedAt.localeCompare(b.failedAt))
  }
  return (await http.get<MoneyProblem[]>('/admin/money-problems')).data
}

// POST /api/admin/payouts/{id}/retry -> PayoutProblem
// 409 "account_not_updated" while the provider has not changed the payout account since the failure.
// 409 "already_retrying" if another admin retried first.
export async function retryPayout(id: string): Promise<MoneyProblem> {
  if (USE_MOCK) {
    await delay(700)
    const found = moneyProblems.find((m) => m.id === id && m.kind === 'payout')
    if (!found || found.kind !== 'payout') throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'failed') throw new ApiError(409, 'already_retrying', 'Already retrying')
    if (!found.accountUpdatedAt) throw new ApiError(409, 'account_not_updated', 'Account not updated')
    found.status = 'retrying'
    found.attempts += 1
    const row = providers.find((p) => p.id === found.providerId)?.payouts.find((p) => p.id === id)
    if (row) row.status = 'open'
    logActivity('payouts', 'payoutRetried', `${found.providerName} · ${found.requestRef}`, null, { name: 'payouts' })
    return clone(found)
  }
  return (await http.post<MoneyProblem>(`/admin/payouts/${id}/retry`)).data
}

// POST /api/admin/refunds/{id}/retry -> RefundProblem   (409 "already_retrying")
// The refund goes back to the original payment method, so a closed card needs the gateway to send it another way.
export async function retryRefund(id: string): Promise<MoneyProblem> {
  if (USE_MOCK) {
    await delay(700)
    const found = moneyProblems.find((m) => m.id === id && m.kind === 'refund')
    if (!found || found.kind !== 'refund') throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'refused') throw new ApiError(409, 'already_retrying', 'Already retrying')
    found.status = 'retrying'
    found.attempts += 1
    logActivity('payouts', 'refundRetried', `${found.customerName} · ${found.requestRef}`, null, { name: 'payouts' })
    return clone(found)
  }
  return (await http.post<MoneyProblem>(`/admin/refunds/${id}/retry`)).data
}
