// Review moderation (UC-A14) and removal (UC-A15)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { clone, logActivity, reviews } from './mock/db'
import type { Review } from './types'

// GET /api/admin/reviews -> Review[]
export async function listReviews(): Promise<Review[]> {
  if (USE_MOCK) {
    await delay()
    return clone(reviews)
  }
  return (await http.get<Review[]>('/admin/reviews')).data
}

// POST /api/admin/reviews/{id}/keep
export async function keepReview(id: string): Promise<void> {
  if (USE_MOCK) {
    await delay(500)
    const found = reviews.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = 'kept'
    logActivity('reviews', 'reviewKept', found.requestRef, null, { name: 'reviews' })
    return
  }
  await http.post(`/admin/reviews/${id}/keep`)
}

// POST /api/admin/reviews/{id}/remove  { reason }
export async function removeReview(id: string, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(600)
    const found = reviews.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    found.status = 'removed'
    found.removedReason = reason
    logActivity('reviews', 'reviewRemoved', found.requestRef, reason, { name: 'reviews' })
    return
  }
  await http.post(`/admin/reviews/${id}/remove`, { reason })
}
