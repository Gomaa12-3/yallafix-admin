// Shapes of the data the admin app gets from the API.
// The Backend project should return exactly these fields.

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'admin'
}

export interface LoginResponse {
  token: string
  user: AdminUser
}

export type QueueItemType = 'application' | 'report' | 'unpaidFee' | 'proofOfWork' | 'review' | 'faultClaim'

export type QueueItemStatus = 'pendingReview' | 'urgent' | 'open' | 'toRecord' | 'flagged' | 'waiting'

export interface QueueItem {
  id: string
  type: QueueItemType
  status: QueueItemStatus
  title: string // already in the admin's language, e.g. "Ahmed Samir, plumber"
  reference: string | null // e.g. request number "#1042"
  createdAt: string // ISO date
}

export interface DashboardCounts {
  customers: number
  providers: number
  activeRequests: number
  stuckRequests: number
  completedToday: number
  openReports: number
}

export interface DashboardData {
  counts: DashboardCounts
  queue: QueueItem[]
  queueTotal: number
  generatedAt: string // ISO date
}
