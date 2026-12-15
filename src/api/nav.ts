// The numbers next to the menu items (things waiting for an admin)
import { http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { addedServices, applications, cancellations, faultClaims, moneyProblems, noShowAppeals, reports, requests, reviews, unpaidFees, warrantyClaims } from './mock/db'
import type { NavCounts } from './types'

// GET /api/admin/nav-counts -> NavCounts
export async function fetchNavCounts(): Promise<NavCounts> {
  if (USE_MOCK) {
    await delay(150)
    return {
      applications: applications.length + addedServices.length,
      requests: requests.filter((r) => r.needsProof).length,
      reports: reports.filter((r) => r.status === 'underReview').length + faultClaims.filter((c) => c.status === 'open').length,
      disputes: noShowAppeals.filter((d) => d.status === 'open').length + warrantyClaims.filter((d) => d.status === 'open').length,
      reviews: reviews.filter((r) => r.status === 'flagged' || r.status === 'new').length,
      unpaidFees: unpaidFees.filter((c) => c.status === 'open').length,
      cancellations: cancellations.filter((c) => c.status === 'awaitingAdmin').length,
      payouts: moneyProblems.filter((m) => m.status === 'failed' || m.status === 'refused').length,
    }
  }
  return (await http.get<NavCounts>('/admin/nav-counts')).data
}
