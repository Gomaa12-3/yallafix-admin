// Customers: list, details and reinstating a suspended account (proposed in OI-19)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ago, clone, customers, logActivity } from './mock/db'
import type { CustomerDetail, CustomerSummary } from './types'

// GET /api/admin/customers -> CustomerSummary[]
export async function listCustomers(): Promise<CustomerSummary[]> {
  if (USE_MOCK) {
    await delay()
    return clone(customers).map(({ id, name, city, status, warnings, warningLimit, outstandingBalance, requestsCount }) => ({ id, name, city, status, warnings, warningLimit, outstandingBalance, requestsCount }))
  }
  return (await http.get<CustomerSummary[]>('/admin/customers')).data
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
