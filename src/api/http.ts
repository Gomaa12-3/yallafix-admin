import axios, { type AxiosError } from 'axios'
import { camelizeKeys, snakeKeys } from './caseConvert'

// true = use the test data in src/api/mock (no backend needed). Set VITE_USE_MOCK=false in .env for the real API.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const TOKEN_KEY = 'yf-admin-token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage blocked: the admin will need to log in again on reload
  }
}

// One error shape for the whole app, whether it comes from the mock or the real API
export class ApiError extends Error {
  status: number
  code: string | null
  fieldErrors: Record<string, string>

  constructor(status: number, code: string | null, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api',
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  // Send snake_case to Laravel (body and query string); FormData uploads are sent as built
  if (config.data && !(config.data instanceof FormData)) config.data = snakeKeys(config.data)
  if (config.params) config.params = snakeKeys(config.params)
  return config
})

interface LaravelError {
  message?: string
  code?: string
  errors?: Record<string, string[] | string>
}

http.interceptors.response.use(
  // Laravel answers in snake_case; the app reads camelCase (see docs/admin-api.md)
  (response) => {
    response.data = camelizeKeys(response.data)
    return response
  },
  (error: AxiosError<LaravelError>) => {
    if (!error.response) {
      return Promise.reject(new ApiError(0, 'network', error.message))
    }
    const { status, data } = error.response
    const fieldErrors: Record<string, string> = {}
    for (const [field, value] of Object.entries(data?.errors ?? {})) {
      // "repair_by" -> "repairBy", so forms can match errors to their fields
      const name = field.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
      fieldErrors[name] = Array.isArray(value) ? String(value[0]) : String(value)
    }
    // Token expired or revoked: the auth store listens for this and sends the admin to login
    if (status === 401) window.dispatchEvent(new CustomEvent('yf:unauthorized'))
    // Admin rights were removed while logged in: the server answers 403 with code "not_admin"
    if (status === 403 && data?.code === 'not_admin') window.dispatchEvent(new CustomEvent('yf:not-admin'))
    return Promise.reject(new ApiError(status, data?.code ?? null, data?.message ?? error.message, fieldErrors))
  },
)
