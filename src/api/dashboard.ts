import { http, USE_MOCK } from './http'
import { delay, mockDashboard } from './mock/data'
import type { DashboardData } from './types'

// GET /api/admin/dashboard -> DashboardData
// Platform numbers for the home page, plus requests per day for the last 7 days.
// What waits for an admin is shown by the menu numbers (GET /admin/nav-counts).
export async function fetchDashboard(locale: string): Promise<DashboardData> {
  if (USE_MOCK) {
    await delay(700)
    return mockDashboard()
  }
  void locale // nothing on the dashboard is translated by the server any more
  const { data } = await http.get<DashboardData>('/admin/dashboard')
  return data
}
