import { http, USE_MOCK } from './http'
import { delay, mockDashboard } from './mock/data'
import type { DashboardData } from './types'

// GET /api/admin/dashboard?locale=en -> DashboardData
// The queue holds the newest items that need the admin's action (max 10), most urgent first.
export async function fetchDashboard(locale: string): Promise<DashboardData> {
  if (USE_MOCK) {
    await delay(700)
    return mockDashboard()
  }
  const { data } = await http.get<DashboardData>('/admin/dashboard', { params: { locale } })
  return data
}
