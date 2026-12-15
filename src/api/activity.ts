// Activity log: every admin action with who did it, when and the reason (BR-R29, POL-NEU-04)
import { http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { activity, clone } from './mock/db'
import type { ActivityFilters, ActivityPage } from './types'

export const ACTIVITY_PAGE_SIZE = 20

// GET /api/admin/activity?area=&admin=&search=&from=&to=&cursor= -> { items, nextCursor }
// from / to are days (yyyy-mm-dd), both included. 422 invalid_range if from is after to.
// Newest first. Pass nextCursor back to get the next page ("Load more").
export async function listActivity(filters: ActivityFilters, cursor: string | null): Promise<ActivityPage> {
  if (USE_MOCK) {
    await delay(500)
    const q = filters.search.trim().toLowerCase()
    const fromTime = filters.from ? new Date(`${filters.from}T00:00:00`).getTime() : -Infinity
    const toTime = filters.to ? new Date(`${filters.to}T23:59:59.999`).getTime() : Infinity
    const matching = activity.filter(
      (entry) =>
        (!filters.area || entry.area === filters.area) &&
        (!filters.admin || entry.adminName === filters.admin) &&
        new Date(entry.at).getTime() >= fromTime &&
        new Date(entry.at).getTime() <= toTime &&
        (!q || `${entry.target} ${entry.detail ?? ''} ${entry.adminName}`.toLowerCase().includes(q)),
    )
    const start = cursor ? Number(cursor) : 0
    const items = matching.slice(start, start + ACTIVITY_PAGE_SIZE)
    const next = start + ACTIVITY_PAGE_SIZE
    return { items: clone(items), nextCursor: next < matching.length ? String(next) : null }
  }
  const params = { area: filters.area || undefined, admin: filters.admin || undefined, search: filters.search || undefined, from: filters.from || undefined, to: filters.to || undefined, cursor: cursor ?? undefined }
  return (await http.get<ActivityPage>('/admin/activity', { params })).data
}

// GET /api/admin/admins -> names of all admins, for the filter
export async function listAdminNames(): Promise<string[]> {
  if (USE_MOCK) {
    await delay(200)
    return ['Haneen', 'Nadia Hegazy', 'Omar Sabry']
  }
  return (await http.get<string[]>('/admin/admins')).data
}
