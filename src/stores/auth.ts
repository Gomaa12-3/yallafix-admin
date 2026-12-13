import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authApi from '@/api/auth'
import { getToken, setToken } from '@/api/http'
import type { AdminUser } from '@/api/types'
import { disconnect } from '@/realtime/connection'

// Shared login state: who is logged in and their token.
// The server decides what an admin may do; this only remembers the session.
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AdminUser | null>(null)
  const token = ref<string | null>(getToken())
  const checked = ref(false) // true once we have checked a saved token with the server
  const sessionExpired = ref(false)

  const isLoggedIn = computed(() => !!token.value && !!user.value)

  async function login(email: string, password: string) {
    const result = await authApi.login(email, password)
    token.value = result.token
    user.value = result.user
    setToken(result.token)
    sessionExpired.value = false
    checked.value = true
  }

  // Runs once when the app opens: if a token was saved, ask the server who it belongs to
  async function restore() {
    if (checked.value) return
    if (!token.value) {
      checked.value = true
      return
    }
    try {
      user.value = await authApi.fetchMe()
    } catch {
      clear()
    } finally {
      checked.value = true
    }
  }

  function clear() {
    disconnect()
    token.value = null
    user.value = null
    setToken(null)
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // Even if the server call fails, forget the session on this device
    }
    clear()
  }

  function expire() {
    clear()
    sessionExpired.value = true
  }

  return { user, token, checked, sessionExpired, isLoggedIn, login, restore, logout, expire }
})
