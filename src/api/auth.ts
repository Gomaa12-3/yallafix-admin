// Login and logout calls. Pages never call axios directly; they use these functions.
import { ApiError, http, USE_MOCK } from './http'
import { delay, MOCK_ADMIN, MOCK_CUSTOMER } from './mock/data'
import { rules } from './mock/db'
import type { AdminUser, LoginResponse } from './types'

// The idle limit follows the current PRM-11 value, like the real server would send
function mockUser(): AdminUser {
  const { password: _hidden, ...user } = MOCK_ADMIN
  void _hidden
  const minutes = rules.find((rule) => rule.code === 'PRM-11')?.fields[0]?.value
  return { ...user, idleTimeoutMinutes: Number(minutes ?? user.idleTimeoutMinutes) }
}

// POST /api/admin/login  { email, password } -> { token, user }
// The server must refuse non-admin accounts with 403 and code "not_admin".
export async function login(email: string, password: string): Promise<LoginResponse> {
  if (USE_MOCK) {
    await delay(800)
    const cleanEmail = email.trim().toLowerCase()
    if (cleanEmail === MOCK_ADMIN.email && password === MOCK_ADMIN.password) {
      return { token: 'mock-admin-token', user: mockUser() }
    }
    if (cleanEmail === MOCK_CUSTOMER.email && password === MOCK_CUSTOMER.password) {
      throw new ApiError(403, 'not_admin', 'Not an admin')
    }
    throw new ApiError(422, 'invalid_credentials', 'Invalid credentials')
  }
  const { data } = await http.post<LoginResponse>('/admin/login', { email, password })
  return data
}

// GET /api/admin/me -> AdminUser  (checks the saved token is still valid; includes idleTimeoutMinutes)
export async function fetchMe(): Promise<AdminUser> {
  if (USE_MOCK) {
    await delay(200)
    return mockUser()
  }
  const { data } = await http.get<AdminUser>('/admin/me')
  return data
}

// POST /api/admin/logout -> 204
export async function logout(): Promise<void> {
  if (USE_MOCK) {
    await delay(200)
    return
  }
  await http.post('/admin/logout')
}
