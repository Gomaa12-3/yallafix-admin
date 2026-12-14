import { afterEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { ApiError, getToken, http, setToken } from './http'

// Make the next request fail with this status and body, without a real server
function failWith(status: number, data: unknown) {
  http.defaults.adapter = (config: InternalAxiosRequestConfig) =>
    Promise.reject(new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, { status, statusText: '', data, headers: {}, config: { ...config, headers: new AxiosHeaders() } }))
}

afterEach(() => {
  http.defaults.adapter = undefined
})

describe('API errors', () => {
  it('turns a Laravel validation error into field errors', async () => {
    failWith(422, { message: 'Invalid', code: 'invalid_amount', errors: { amount: ['Must be a whole number'] } })
    const error = (await http.get('/x').catch((e: unknown) => e)) as ApiError
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(422)
    expect(error.code).toBe('invalid_amount')
    expect(error.fieldErrors).toEqual({ amount: 'Must be a whole number' })
  })

  it('a 401 tells the app the session is over', async () => {
    const heard = vi.fn()
    window.addEventListener('yf:unauthorized', heard)
    failWith(401, { message: 'Unauthenticated' })
    await http.get('/x').catch(() => {})
    expect(heard).toHaveBeenCalledTimes(1)
    window.removeEventListener('yf:unauthorized', heard)
  })

  it('a 403 "not_admin" logs out, any other 403 does not', async () => {
    const heard = vi.fn()
    window.addEventListener('yf:not-admin', heard)
    failWith(403, { code: 'forbidden' })
    await http.get('/x').catch(() => {})
    expect(heard).not.toHaveBeenCalled()
    failWith(403, { code: 'not_admin' })
    await http.get('/x').catch(() => {})
    expect(heard).toHaveBeenCalledTimes(1)
    window.removeEventListener('yf:not-admin', heard)
  })

  it('no connection becomes status 0 "network"', async () => {
    http.defaults.adapter = (config) => Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config))
    const error = (await http.get('/x').catch((e: unknown) => e)) as ApiError
    expect(error.status).toBe(0)
    expect(error.code).toBe('network')
  })
})

describe('token storage', () => {
  it('saves, sends and clears the token', async () => {
    setToken('abc')
    expect(getToken()).toBe('abc')
    let sent: unknown
    http.defaults.adapter = (config) => {
      sent = config.headers.Authorization
      return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
    }
    await http.get('/x')
    expect(sent).toBe('Bearer abc')
    setToken(null)
    expect(getToken()).toBeNull()
  })
})
