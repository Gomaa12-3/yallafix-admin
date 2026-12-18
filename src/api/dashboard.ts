import { http, USE_MOCK } from './http'
import { delay, mockDashboard } from './mock/data'
import { customers, providers, requests } from './mock/db'
import type { DashboardData, TrendPeriod, TrendPoint } from './types'

const HOUR = 60 * 60 * 1000
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

// The week starts on Saturday, as in Egypt
function weekStart(now = new Date()) {
  const day = new Date(now)
  day.setHours(12, 0, 0, 0)
  day.setDate(day.getDate() - ((day.getDay() + 1) % 7))
  return isoDay(day)
}

// GET /api/admin/dashboard -> DashboardData
// Platform numbers for the home page, requests per day for the last 7 days,
// requests about to expire, money this week and people close to suspension.
// What waits for an admin is shown by the menu numbers (GET /admin/nav-counts).
export async function fetchDashboard(locale: string): Promise<DashboardData> {
  if (USE_MOCK) {
    await delay(700)
    const base = mockDashboard()
    const now = Date.now()
    base.expiringSoon = requests
      .filter((r) => r.deadlineAt && new Date(r.deadlineAt).getTime() - now <= HOUR && new Date(r.deadlineAt).getTime() > now)
      .filter((r) => r.status === 'pending' || (r.status === 'accepted' && r.payments.depositStatus === 'waiting'))
      .sort((a, b) => a.deadlineAt!.localeCompare(b.deadlineAt!))
      .map((r) => ({ id: r.id, ref: r.ref, category: r.category, providerName: r.providerName, kind: r.status === 'pending' ? 'answer' : 'deposit', deadlineAt: r.deadlineAt! }))
    base.nearLimit = [
      ...providers.filter((p) => p.status === 'active' && p.warnings === p.warningLimit - 1).map((p) => ({ id: p.id, role: 'provider' as const, name: p.name, warnings: p.warnings, limit: p.warningLimit })),
      ...customers.filter((c) => c.status === 'active' && c.warnings === c.warningLimit - 1).map((c) => ({ id: c.id, role: 'customer' as const, name: c.name, warnings: c.warnings, limit: c.warningLimit })),
    ].sort((a, b) => b.warnings - a.warnings || a.name.localeCompare(b.name))
    base.moneyThisWeek.weekStart = weekStart()
    return base
  }
  void locale // nothing on the dashboard is translated by the server any more
  const { data } = await http.get<DashboardData>('/admin/dashboard')
  return data
}

// GET /api/admin/dashboard/trend?period=week|month|year -> TrendPoint[]
// week and month: one point per day (7 or 30); year: one point per month (12). Oldest first; the last one is still going.
export async function fetchTrend(period: TrendPeriod): Promise<TrendPoint[]> {
  if (USE_MOCK) {
    await delay(500)
    if (period === 'week') return mockDashboard().last7Days
    if (period === 'month') {
      return Array.from({ length: 30 }, (_, index) => {
        const day = new Date()
        day.setHours(12, 0, 0, 0)
        day.setDate(day.getDate() - (29 - index))
        const weekend = day.getDay() === 5 ? -9 : 0 // Fridays are quieter
        return { date: isoDay(day), requests: index === 29 ? 51 : 36 + Math.round(index * 0.6) + ((index * 7) % 11) + weekend }
      })
    }
    const monthly = [820, 870, 940, 1010, 980, 1120, 1190, 1150, 1260, 1340, 1410, 830]
    return monthly.map((requests, index) => {
      const month = new Date()
      month.setDate(1)
      month.setHours(12, 0, 0, 0)
      month.setMonth(month.getMonth() - (11 - index))
      return { date: isoDay(month), requests }
    })
  }
  const { data } = await http.get<TrendPoint[]>('/admin/dashboard/trend', { params: { period } })
  return data
}
