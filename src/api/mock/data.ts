// Test data so the admin app works before the Laravel API is ready.
import type { AdminUser, DashboardData } from '../types'

// Waits like a real network call, so loading states can be seen
export function delay(ms = 600) {
  // No waiting in automated tests, so they run fast
  return new Promise((resolve) => setTimeout(resolve, import.meta.env.MODE === 'test' ? 0 : ms))
}

export const MOCK_ADMIN: AdminUser & { password: string } = {
  id: 1,
  name: 'Haneen',
  email: 'admin@yallafix.test',
  password: 'Password123!',
  role: 'admin',
  idleTimeoutMinutes: 30,
}

// A customer account, to test that non-admins are refused
export const MOCK_CUSTOMER = {
  email: 'customer@yallafix.test',
  password: 'Password123!',
}


export function mockDashboard(): DashboardData {
  return {
    counts: {
      customers: 1248,
      providers: 186,
      activeRequests: 42,
      stuckRequests: 3,
      completedToday: 27,
      openReports: 5,
      admins: 3,
      pendingApplications: 3,
      awaitingProof: 1,
    },
    // Today is still going, so it is usually lower than a full day
    last7Days: [38, 44, 41, 52, 49, 57, 51].map((requests, index) => {
      const day = new Date()
      day.setHours(12, 0, 0, 0)
      day.setDate(day.getDate() - (6 - index))
      return { date: day.toISOString().slice(0, 10), requests }
    }),
    expiringSoon: [],
    moneyThisWeek: { deposits: 6420, finalFees: 48350, commission: 4835, weekStart: '' },
    nearLimit: [],
    generatedAt: new Date().toISOString(),
  }
}
