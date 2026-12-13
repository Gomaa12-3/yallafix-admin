// Analytics (UC-A21). All numbers are counted by the server.
import { http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { providers } from './mock/db'
import type { AnalyticsData, AnalyticsPeriod } from './types'

// Same numbers every time for the same filters, so the test charts don't jump around
function seeded(seed: number) {
  let value = seed % 2147483647
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

// Turn a period into its last day and number of days (local time)
function periodBounds(period: AnalyticsPeriod): { end: Date; days: number } {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if ('days' in period) return { end: today, days: period.days }
  const start = new Date(`${period.from}T00:00:00`)
  const end = new Date(`${period.to}T00:00:00`)
  return { end, days: Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1 }
}

function mockAnalytics(period: AnalyticsPeriod, categoryId: string | null): AnalyticsData {
  const { end, days } = periodBounds(period)
  const random = seeded(days * 31 + end.getDate() * 13 + (categoryId ? categoryId.length * 97 + categoryId.charCodeAt(categoryId.length - 1) : 7))
  const share = categoryId ? 0.18 : 1
  const daily: AnalyticsData['daily'] = []
  // Nothing happened before the platform launched (first approved provider, Jan 2026)
  const launch = new Date('2026-01-20T00:00:00')
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(end.getTime() - i * 86_400_000)
    if (day < launch) {
      daily.push({ date: day.toISOString(), requests: 0, completed: 0 })
      continue
    }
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
    providerResponse: mockProviderResponse(totalRequests, share, random),
  }
}

function mockProviderResponse(totalRequests: number, share: number, random: () => number): AnalyticsData['providerResponse'] {
  if (totalRequests === 0) return []
  return providers
    .filter((p) => p.status !== 'removed')
    .map((p) => {
      const received = Math.round((totalRequests / 9) * share * (0.4 + random() * 0.8))
      const answered = Math.round(received * Math.min(1, (p.responseRate + (random() - 0.5) * 8) / 100))
      return {
        providerId: p.id,
        name: p.name,
        received,
        answered,
        expired: received - answered,
        answerRate: received ? Math.round((answered / received) * 100) : 0,
        avgAnswerMinutes: answered ? Math.round(6 + (100 - p.responseRate) * 1.4 + random() * 10) : null,
      }
    })
    .filter((row) => row.received >= 5)
    .sort((a, b) => a.answerRate - b.answerRate || b.expired - a.expired)
    .slice(0, 10)
}

// GET /api/admin/analytics?days=30&category=cat-1            (last 7/30/90 days)
// GET /api/admin/analytics?from=2026-10-01&to=2026-10-31&category=   (custom, max 366 days; 422 invalid_range)
export async function fetchAnalytics(period: AnalyticsPeriod, categoryId: string | null): Promise<AnalyticsData> {
  if (USE_MOCK) {
    await delay(800)
    return mockAnalytics(period, categoryId)
  }
  return (await http.get<AnalyticsData>('/admin/analytics', { params: { ...period, category: categoryId ?? undefined } })).data
}
