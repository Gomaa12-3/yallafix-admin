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

describe('field names on the wire', () => {
  it('sends snake_case and reads camelCase', async () => {
    let sentBody: unknown
    let sentParams: unknown
    http.defaults.adapter = (config) => {
      sentBody = JSON.parse(config.data as string)
      sentParams = config.params
      return Promise.resolve({ data: { request_ref: '#1', no_show: null }, status: 200, statusText: 'OK', headers: {}, config })
    }
    const response = await http.post('/x', { repairBy: '2026-12-20' }, { params: { providerId: 'prv-3' } })
    expect(sentBody).toEqual({ repair_by: '2026-12-20' })
    expect(sentParams).toEqual({ provider_id: 'prv-3' })
    expect(response.data).toEqual({ requestRef: '#1', noShow: null })
  })

  it('field errors use the app names', async () => {
    failWith(422, { code: 'invalid_date', errors: { repair_by: ['Pick a later date'] } })
    const error = (await http.post('/x', {}).catch((e: unknown) => e)) as ApiError
    expect(error.fieldErrors).toEqual({ repairBy: 'Pick a later date' })
  })
})
