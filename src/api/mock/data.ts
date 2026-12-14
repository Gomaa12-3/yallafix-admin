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

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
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
    queue: [
      { id: 'apl-3', type: 'noShowAppeal', status: 'waiting', title: 'Customer says he was home', reference: '#1028', createdAt: minutesAgo(300) },
      { id: 'wty-2', type: 'warrantyClaim', status: 'waiting', title: 'Provider refused a warranty repair', reference: '#1036', createdAt: minutesAgo(420) },
      { id: 'can-5', type: 'cancellationCharge', status: 'waiting', title: 'Cleaning cancelled during work', reference: '#1040', createdAt: minutesAgo(55) },
      { id: 'rep-31', type: 'report', status: 'urgent', title: 'Provider did not come', reference: '#1049', createdAt: minutesAgo(12) },
      { id: 'fee-8', type: 'unpaidFee', status: 'open', title: 'Carpentry, EGP 420', reference: '#1042', createdAt: minutesAgo(48) },
      { id: 'app-77', type: 'application', status: 'pendingReview', title: 'Ahmed Samir, plumber', reference: null, createdAt: minutesAgo(130) },
      { id: 'pow-19', type: 'proofOfWork', status: 'toRecord', title: 'Plumbing, Nasr City', reference: '#1038', createdAt: minutesAgo(200) },
      { id: 'clm-4', type: 'faultClaim', status: 'waiting', title: 'Customer cancelled: provider late', reference: '#1035', createdAt: minutesAgo(320) },
      { id: 'rev-12', type: 'review', status: 'flagged', title: 'Review on Mona Khaled', reference: null, createdAt: minutesAgo(1500) },
      { id: 'app-76', type: 'application', status: 'pendingReview', title: 'Youssef Ali, AC technician', reference: null, createdAt: minutesAgo(2900) },
    ],
    queueTotal: 13,
    generatedAt: new Date().toISOString(),
  }
}
