// Analytics (UC-A21). All numbers are counted by the server.
import { http, USE_MOCK } from './http'
import { delay } from './mock/data'
import type { AnalyticsData } from './types'

// Same numbers every time for the same filters, so the test charts don't jump around
function seeded(seed: number) {
  let value = seed % 2147483647
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

function mockAnalytics(days: number, categoryId: string | null): AnalyticsData {
  const random = seeded(days * 31 + (categoryId ? categoryId.length * 97 + categoryId.charCodeAt(categoryId.length - 1) : 7))
  const share = categoryId ? 0.18 : 1
  const daily: AnalyticsData['daily'] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today.getTime() - i * 86_400_000)
    const weekend = day.getDay() === 5 ? 0.7 : 1
    const requests = Math.round((38 + random() * 22 + (days - i) * 0.15) * share * weekend)
    const completed = Math.round(requests * (0.62 + random() * 0.14))
    daily.push({ date: day.toISOString(), requests, completed })
  }
  const totalRequests = daily.reduce((sum, d) => sum + d.requests, 0)
  const totalCompleted = daily.reduce((sum, d) => sum + d.completed, 0)
  const cancelled = Math.round(totalRequests * 0.11)
  const moneyByWeek: AnalyticsData['moneyByWeek'] = []
  for (let i = 0; i < daily.length; i += 7) {
    const week = daily.slice(i, i + 7)
    const req = week.reduce((sum, d) => sum + d.requests, 0)
    const done = week.reduce((sum, d) => sum + d.completed, 0)
    moneyByWeek.push({ weekStart: week[0]!.date, deposits: Math.round(req * 27.4), fees: Math.round(done * 96.8) })
  }
  return {
    totals: {
      requests: totalRequests,
      completed: totalCompleted,
      cancelled,
      depositsEgp: moneyByWeek.reduce((sum, w) => sum + w.deposits, 0),
      feesEgp: moneyByWeek.reduce((sum, w) => sum + w.fees, 0),
    },
    daily,
    cancellationsByParty: { customer: Math.round(cancelled * 0.58), provider: Math.round(cancelled * 0.29), system: Math.round(cancelled * 0.13) },
    rejectionsByReason: [
      { reason: 'busy', count: Math.round(totalRequests * 0.041) },
      { reason: 'outsideArea', count: Math.round(totalRequests * 0.023) },
      { reason: 'priceTooLow', count: Math.round(totalRequests * 0.012) },
      { reason: 'other', count: Math.round(totalRequests * 0.007) },
    ],
    proofOfWork: { verified: Math.round(totalCompleted * 0.71), discrepancy: Math.round(totalCompleted * 0.04), notRecorded: Math.round(totalCompleted * 0.25) },
    moneyByWeek,
  }
}

// GET /api/admin/analytics?days=30&category=cat-1 -> AnalyticsData
export async function fetchAnalytics(days: number, categoryId: string | null): Promise<AnalyticsData> {
  if (USE_MOCK) {
    await delay(800)
    return mockAnalytics(days, categoryId)
  }
  return (await http.get<AnalyticsData>('/admin/analytics', { params: { days, category: categoryId ?? undefined } })).data
}
