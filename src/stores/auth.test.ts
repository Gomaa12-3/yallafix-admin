import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { getToken } from '@/api/http'
import { useAuthStore } from './auth'

beforeEach(() => setActivePinia(createPinia()))

describe('auth store', () => {
  it('logs in and keeps the token', async () => {
    const auth = useAuthStore()
    await auth.login('admin@yallafix.test', 'Password123!')
    expect(auth.isLoggedIn).toBe(true)
    expect(getToken()).toBe('mock-admin-token')
  })

  it('remembers why the session ended, for the login page', async () => {
    const auth = useAuthStore()
    await auth.login('admin@yallafix.test', 'Password123!')
    auth.expire('notAdmin')
    expect(auth.isLoggedIn).toBe(false)
    expect(auth.endReason).toBe('notAdmin')
    expect(getToken()).toBeNull()

    await auth.login('admin@yallafix.test', 'Password123!')
    expect(auth.endReason).toBeNull()
    await auth.idleLogout()
    expect(auth.endReason).toBe('idle')
  })

  it('restores a saved session on reload', async () => {
    localStorage.setItem('yf-admin-token', 'mock-admin-token')
    const auth = useAuthStore()
    auth.token = 'mock-admin-token'
    await auth.restore()
    expect(auth.user?.email).toBe('admin@yallafix.test')
  })
})
