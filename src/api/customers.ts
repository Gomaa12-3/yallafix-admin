// Customers: list, details and reinstating a suspended account (proposed in OI-19)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, customers, logActivity } from './mock/db'
import type { CustomerDetail, CustomerStatus, CustomerSummary } from './types'
import { countBy, slicePage, type Page } from './paging'

export type CustomerSort = 'balance' | 'name' | 'requests' | 'warnings'
export interface CustomerFilters {
  status: CustomerStatus | 'all'
  search: string // name or city
  sort: CustomerSort
  dir: 'asc' | 'desc'
}

// GET /api/admin/customers?status=&search=&sort=balance&dir=desc&cursor= -> { items, nextCursor, counts }
// Sorted by the server. Default: money owed first (sort=balance, dir=desc); ties by most warnings, then name
export async function listCustomers(filters: CustomerFilters, cursor: string | null): Promise<Page<CustomerSummary, CustomerStatus>> {
  if (USE_MOCK) {
    await delay()
    const q = filters.search.trim().toLowerCase()
    const matching = customers
      .filter((c) => filters.status === 'all' || c.status === filters.status)
      .filter((c) => !q || `${c.name} ${c.city}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const by = { balance: a.outstandingBalance - b.outstandingBalance, name: a.name.localeCompare(b.name), requests: a.requestsCount - b.requestsCount, warnings: a.warnings - b.warnings }[filters.sort]
        return (filters.dir === 'asc' ? by : -by) || b.warnings - a.warnings || a.name.localeCompare(b.name)
      })
      .map(({ id, name, city, status, warnings, warningLimit, outstandingBalance, requestsCount }) => ({ id, name, city, status, warnings, warningLimit, outstandingBalance, requestsCount }))
    return { ...slicePage(clone(matching), cursor), counts: countBy(customers, (c) => c.status) }
  }
  const params = { status: filters.status === 'all' ? undefined : filters.status, search: filters.search.trim() || undefined, sort: filters.sort, dir: filters.dir, cursor: cursor ?? undefined }
  return (await http.get<Page<CustomerSummary, CustomerStatus>>('/admin/customers', { params })).data
}

// GET /api/admin/customers/{id} -> CustomerDetail
export async function getCustomer(id: string): Promise<CustomerDetail> {
  if (USE_MOCK) {
    await delay()
    const found = customers.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    return clone(found)
  }
  return (await http.get<CustomerDetail>(`/admin/customers/${id}`)).data
}

// POST /api/admin/customers/{id}/reinstate  { reason }
// Warnings are never reset (UC-C16); only the suspension is lifted.
export async function reinstateCustomer(id: string, reason: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const found = customers.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (found.status !== 'suspended') throw new ApiError(409, 'not_suspended', 'Not suspended')
    found.status = 'active'
    found.history.push({ at: ago(0), text: `Reinstated: ${reason}` })
    logActivity('customers', 'customerReinstated', found.name, reason, { name: 'customerDetail', params: { id } })
    return
  }
  await http.post(`/admin/customers/${id}/reinstate`, { reason })
}
