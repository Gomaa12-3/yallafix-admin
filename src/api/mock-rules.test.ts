// The test (mock) API follows the same rules the real server must follow.
// These tests make sure the screens are built against the right behaviour:
// if one fails after a change, a rule from the use cases was broken.
import { describe, expect, it } from 'vitest'
import { ApiError } from './http'
import { decideApplication, verifyId } from './applications'
import { dismissReport, recordFinding, takeAction } from './reports'
import { setCancellationCharge } from './cancellations'
import { listRules, saveRules, getRuleHistory } from './rules'
import { listCustomers, reinstateCustomer } from './customers'
import { listProviders } from './providers'
import { listRequests } from './requests'
import { listActivity } from './activity'
import { fetchAnalytics } from './analytics'
import { login } from './auth'
import { localDateInput } from '@/utils/dates'

// Expect a call to fail with this HTTP status and error code
async function rejects(promise: Promise<unknown>, status: number, code: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).status).toBe(status)
  expect((error as ApiError).code).toBe(code)
}

describe('login', () => {
  it('accepts the admin and refuses a customer with not_admin', async () => {
    const result = await login('admin@yallafix.test', 'Password123!')
    expect(result.user.role).toBe('admin')
    expect(result.user.idleTimeoutMinutes).toBe(30)
    await rejects(login('customer@yallafix.test', 'Password123!'), 403, 'not_admin')
    await rejects(login('admin@yallafix.test', 'wrong'), 422, 'invalid_credentials')
  })
})

describe('applications (UC-A02, UC-A03)', () => {
  it('cannot approve until the ID is verified', async () => {
    await rejects(decideApplication('app-77', { decision: 'approve' }), 409, 'id_not_verified')
    await verifyId('app-77', 'verified', 'Matches the selfie')
    await expect(decideApplication('app-77', { decision: 'approve' })).resolves.toBeUndefined()
  })
})

describe('reports (UC-A19, UC-A20, UC-A23)', () => {
  it('needs a finding before dismissing or acting', async () => {
    await rejects(dismissReport('rep-31', 'No proof'), 409, 'no_finding')
    await rejects(takeAction('rep-31', [{ action: 'warning', reason: 'No-show' }]), 409, 'no_breach_finding')
  })

  it('a "no breach" finding allows dismiss but not action', async () => {
    await recordFinding('rep-29', 'noBreach', 'Chat is polite')
    await rejects(takeAction('rep-29', [{ action: 'warning', reason: 'x' }]), 409, 'no_breach_finding')
    await expect(dismissReport('rep-29', 'Chat is polite')).resolves.toBeUndefined()
  })

  it('a finding can only be recorded once', async () => {
    await recordFinding('rep-33', 'breach', 'Unsafe mixing confirmed')
    await rejects(recordFinding('rep-33', 'noBreach', 'changed my mind'), 409, 'finding_exists')
  })
})

describe('cancellation charges (UC-A27)', () => {
  it('refuses decimals and negative amounts, then invoices once', async () => {
    await rejects(setCancellationCharge('can-5', 10.5, 'x'), 422, 'invalid_amount')
    await rejects(setCancellationCharge('can-5', -1, 'x'), 422, 'invalid_amount')
    await setCancellationCharge('can-5', 300, 'Two sockets installed')
    await rejects(setCancellationCharge('can-5', 300, 'again'), 409, 'already_invoiced')
  })
})

describe('business rules (UC-A22)', () => {
  it('refuses a save based on an old version (another admin saved first)', async () => {
    const rule = (await listRules()).find((r) => r.code === 'PRM-02')!
    const change = { code: 'PRM-02', key: 'value', value: 40, version: rule.version }
    await saveRules([change], 'More time', localDateInput())
    await rejects(saveRules([{ ...change, value: 50 }], 'Even more', localDateInput()), 409, 'stale')
    const history = await getRuleHistory('PRM-02')
    expect(history[0]!.values[0]!.value).toBe(40) // newest first
  })

  it('refuses values outside the allowed range', async () => {
    const rule = (await listRules()).find((r) => r.code === 'PRM-11')!
    await rejects(saveRules([{ code: 'PRM-11', key: 'value', value: 1, version: rule.version }], 'x', localDateInput()), 422, 'out_of_range')
  })
})

describe('customers', () => {
  it('lists money owed first and pages 20 at a time', async () => {
    const first = await listCustomers({ status: 'all', search: '', sort: 'balance', dir: 'desc' }, null)
    expect(first.items).toHaveLength(20)
    expect(first.items[0]!.outstandingBalance).toBeGreaterThan(0)
    expect(first.nextCursor).not.toBeNull()
    const second = await listCustomers({ status: 'all', search: '', sort: 'balance', dir: 'desc' }, first.nextCursor)
    const ids = new Set([...first.items, ...second.items].map((c) => c.id))
    expect(ids.size).toBe(first.items.length + second.items.length)
    expect(first.counts.suspended).toBe(2)
  })

  it('only a suspended customer can be reinstated', async () => {
    await rejects(reinstateCustomer('cus-9', 'x'), 409, 'not_suspended')
    await reinstateCustomer('cus-14', 'Paid everything')
    const page = await listCustomers({ status: 'suspended', search: '', sort: 'balance', dir: 'desc' }, null)
    expect(page.items.map((c) => c.id)).not.toContain('cus-14')
  })
})

describe('sorting long lists on the server', () => {
  it('sorts providers by any column, both ways, across all pages', async () => {
    const byRating = await listProviders({ status: 'all', search: '', sort: 'rating', dir: 'desc' }, null)
    const ratings = byRating.items.map((p) => p.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a))
    const byName = await listProviders({ status: 'all', search: '', sort: 'name', dir: 'asc' }, null)
    const names = byName.items.map((p) => p.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('sorts customers by requests, lowest first', async () => {
    const all: number[] = []
    let cursor: string | null = null
    do {
      const page = await listCustomers({ status: 'all', search: '', sort: 'requests', dir: 'asc' }, cursor)
      all.push(...page.items.map((c) => c.requestsCount))
      cursor = page.nextCursor
    } while (cursor)
    expect(all).toEqual([...all].sort((a, b) => a - b))
  })
})

describe('providers and requests filters', () => {
  it('filters providers by status and search', async () => {
    const page = await listProviders({ status: 'active', search: 'salma', sort: 'name', dir: 'asc' }, null)
    expect(page.items.map((p) => p.name)).toEqual(['Salma Tarek'])
    expect(page.counts).toMatchObject({ active: 5, suspended: 1, removed: 1 })
  })

  it('filters requests by provider and by an empty date range', async () => {
    const byProvider = await listRequests({ providerId: 'prv-12', customer: '', from: '', to: '' })
    expect(byProvider.length).toBeGreaterThan(0)
    const future = await listRequests({ providerId: '', customer: '', from: '2030-01-01', to: '2030-01-02' })
    expect(future).toEqual([])
  })
})

describe('activity log (BR-R29)', () => {
  it('records every admin action, newest first', async () => {
    await verifyId('app-76', 'refused', 'Name does not match')
    const page = await listActivity({ area: '', admin: '', search: '', from: '', to: '' }, null)
    expect(page.items[0]).toMatchObject({ action: 'idRefused', target: expect.any(String), detail: 'Name does not match' })
    const onlyRules = await listActivity({ area: 'rules', admin: '', search: '', from: '', to: '' }, null)
    expect(onlyRules.items.every((e) => e.area === 'rules')).toBe(true)
  })
})

describe('activity log date filter', () => {
  it('keeps only entries between the two days, both included', async () => {
    const all = await listActivity({ area: '', admin: '', search: '', from: '', to: '' }, null)
    const local = (iso: string) => {
      const d = new Date(iso)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
    const page = await listActivity({ area: '', admin: '', search: '', from: local(all.items[3]!.at), to: local(all.items[3]!.at) }, null)
    expect(page.items.length).toBeGreaterThan(0)
    expect(page.items.every((e) => local(e.at) === local(all.items[3]!.at))).toBe(true)
    const none = await listActivity({ area: '', admin: '', search: '', from: '2030-01-01', to: '2030-01-31' }, null)
    expect(none.items).toEqual([])
  })
})

describe('analytics (UC-A21)', () => {
  it('a custom range returns one point per day', async () => {
    const data = await fetchAnalytics({ from: '2026-10-01', to: '2026-10-31' }, null)
    expect(data.daily).toHaveLength(31)
  })

  it('lists slow providers lowest answer rate first, with at least 5 requests', async () => {
    const data = await fetchAnalytics({ days: 30 }, null)
    const rates = data.providerResponse.map((r) => r.answerRate)
    expect(rates).toEqual([...rates].sort((a, b) => a - b))
    expect(data.providerResponse.every((r) => r.received >= 5 && r.answered + r.expired === r.received)).toBe(true)
  })

  it('a range before launch has no requests', async () => {
    const data = await fetchAnalytics({ from: '2025-12-01', to: '2025-12-31' }, null)
    expect(data.totals.requests).toBe(0)
    expect(data.providerResponse).toEqual([])
  })
})

describe('customer-not-here appeals (OI-21)', () => {
  it('removing the charge also removes the warning and the balance', async () => {
    const { decideAppeal, listDisputes } = await import('./disputes')
    const { getCustomer } = await import('./customers')
    const { getRequest } = await import('./requests')
    const before = await getCustomer('cus-9')
    await decideAppeal('apl-3', 'overturned', 'The WhatsApp message came after he left')
    const after = await getCustomer('cus-9')
    expect(after.warnings).toBe(before.warnings - 1)
    expect(after.outstandingBalance).toBe(before.outstandingBalance - 150)
    expect((await getRequest('r-1028')).noShow!.charge.status).toBe('removed')
    const appeal = (await listDisputes()).find((d) => d.id === 'apl-3')!
    expect(appeal.status).toBe('overturned')
    await rejects(decideAppeal('apl-3', 'upheld', 'second try'), 409, 'already_decided')
  })
})

describe('warranty refusals (OI-16)', () => {
  it('ordering a repair needs a date that is not in the past', async () => {
    const { decideWarranty } = await import('./disputes')
    await rejects(decideWarranty('wty-2', { result: 'repairOrdered', reason: 'Within warranty', repairBy: '2020-01-01' }), 422, 'invalid_date')
    await decideWarranty('wty-2', { result: 'repairOrdered', reason: 'Within warranty', repairBy: localDateInput(2) })
    await rejects(decideWarranty('wty-2', { result: 'refusalAccepted', reason: 'x' }), 409, 'already_decided')
    const page = await listActivity({ area: 'disputes', admin: '', search: '', from: '', to: '' }, null)
    expect(page.items[0]!.action).toBe('warrantyRepairOrdered')
  })
})

describe('late payment after cover (OI-20)', () => {
  it('the provider gets the share once: cover now, the rest later', async () => {
    const { listUnpaidFees, decideUnpaidFee } = await import('./fees')
    const covered = (await listUnpaidFees()).filter((c) => c.payout)
    for (const item of covered) expect(item.payout!.coverPaid + item.payout!.rest).toBe(item.payout!.share)
    const late = covered.find((c) => c.latePayment)!
    expect(late.status).toBe('covered') // the case stays Covered after a late payment
    expect(late.payout!.restStatus).toBe('sent')

    await decideUnpaidFee('fee-8', 'covered', 'No payment after reminders')
    const fee8 = (await listUnpaidFees()).find((c) => c.id === 'fee-8')!
    expect(fee8.payout).toMatchObject({ coverPaid: 210, restStatus: 'waitingForCustomer' })
  })
})

describe('provider did not come (OI-22)', () => {
  it('shows on the request and on the provider', async () => {
    const { getRequest } = await import('./requests')
    const { getProvider } = await import('./providers')
    const request = await getRequest('r-1030')
    expect(request.endReason).toBe('providerNoShow')
    expect(request.noShow).toMatchObject({ kind: 'provider', endedBy: 'system', depositCarriedOver: true })
    expect((await getProvider('prv-21')).missedVisits).toBe(1)
    const board = await listRequests({ providerId: 'prv-21', customer: '', from: '', to: '' })
    expect(board.find((r) => r.id === 'r-1030')!.endReason).toBe('providerNoShow')
  })
})

describe('things from the class diagram and ERD', () => {
  it('every ended request has an end reason that belongs to its status (request_end_reasons)', async () => {
    const { END_REASONS } = await import('./types')
    const board = await listRequests({ providerId: '', customer: '', from: '', to: '' })
    for (const r of board) {
      if (r.status === 'rejected' || r.status === 'expired' || r.status === 'cancelled') {
        expect(r.endReason).not.toBeNull()
        expect((END_REASONS[r.status] as readonly string[]).includes(r.endReason!)).toBe(true)
      } else expect(r.endReason).toBeNull()
    }
  })

  it('warning points on the record match the total from the server (user_warning_points)', async () => {
    const { getProvider } = await import('./providers')
    const { getCustomer } = await import('./customers')
    for (const id of ['prv-12', 'prv-7', 'prv-15', 'prv-21', 'prv-4']) {
      const p = await getProvider(id)
      expect(p.warningList.reduce((sum, w) => sum + w.points, 0)).toBe(p.warnings)
    }
    const stopped = (await getProvider('prv-7')).warningList.find((w) => w.kind === 'providerStoppedWork')!
    expect(stopped.points).toBe(2) // BR-R50: stopping In Progress counts double
    const c = await getCustomer('cus-7')
    expect(c.warningList.reduce((sum, w) => sum + w.points, 0)).toBe(c.warnings)
  })

  it('a stopped job takes a partial payment no higher than the server allows (UC-A18 A4)', async () => {
    const { getRequest, recordProofOfWork } = await import('./requests')
    const before = await getRequest('r-1032')
    expect(before.stoppedWork).toEqual({ maxPartialPayment: 600 })
    expect(before.photos.stop.length).toBeGreaterThan(0)
    await rejects(recordProofOfWork('r-1032', 'discrepancy', 'Tap left loose', 900), 422, 'invalid')
    await recordProofOfWork('r-1032', 'discrepancy', 'Tap left loose', 200)
    const after = await getRequest('r-1032')
    expect(after.proofOfWork).toMatchObject({ result: 'discrepancy', partialPayment: 200 })
    expect(after.needsProof).toBe(false)
  })

  it('a failed payout can be retried only after the provider changes the account', async () => {
    const { listMoneyProblems, retryPayout, retryRefund } = await import('./payouts')
    await rejects(retryPayout('set-64'), 409, 'account_not_updated')
    const retried = await retryPayout('set-87')
    expect(retried).toMatchObject({ status: 'retrying', attempts: 2 })
    await rejects(retryPayout('set-87'), 409, 'already_retrying')
    await retryRefund('ref-12')
    const open = (await listMoneyProblems()).filter((m) => m.status === 'failed' || m.status === 'refused')
    expect(open.map((m) => m.id)).toEqual(['set-64'])
  })

  it('categories keep the order the admin sets (service_categories.sort_order)', async () => {
    const { listCategories, reorderCategories } = await import('./categories')
    const ids = (await listCategories()).map((c) => c.id)
    const flipped = [ids[1]!, ids[0]!, ...ids.slice(2)]
    expect((await reorderCategories(flipped)).map((c) => c.id)).toEqual(flipped)
    expect((await listCategories()).map((c) => c.id)).toEqual(flipped)
    await rejects(reorderCategories(flipped.slice(1)), 409, 'order_changed')
  })
})
