// Review moderation (UC-A14) and removal (UC-A15)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { clone, logActivity, reviews } from './mock/db'
import type { Review } from './types'
import { countBy, slicePage, type Page } from './paging'

export interface ReviewFilters {
  status: Review['status']
}

// GET /api/admin/reviews?status=flagged&cursor= -> { items, nextCursor, counts }   newest first
export async function listReviews(filters: ReviewFilters, cursor: string | null): Promise<Page<Review, Review['status']>> {
  if (USE_MOCK) {
    await delay()
    const matching = reviews.filter((r) => r.status === filters.status).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return { ...slicePage(clone(matching), cursor), counts: countBy(reviews, (r) => r.status) }
  }
  return (await http.get<Page<Review, Review['status']>>('/admin/reviews', { params: { status: filters.status, cursor: cursor ?? undefined } })).data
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
