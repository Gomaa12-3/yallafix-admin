import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchDashboard } from '@/api/dashboard'
import type { DashboardData } from '@/api/types'
import { liveState, listenPrivate, REALTIME_ENABLED } from '@/realtime/connection'

const REFRESH_EVERY_MS = 60_000

// Loads the dashboard (UC-A01).
// Live: when Laravel Echo is connected, the server pushes "DashboardUpdated" and we reload at once.
// Fallback: when live updates are off or the connection drops, we reload every minute (UC-A01 A2).
export function useDashboard() {
  const { locale } = useI18n()
  const data = ref<DashboardData | null>(null)
  const loading = ref(true) // first load
  const refreshing = ref(false) // later reloads (keep old data on screen)
  const error = ref(false)
  let timer: number | undefined
  let stopListening: (() => void) | null = null
  let requestId = 0

  async function load() {
    const id = ++requestId
    if (data.value) refreshing.value = true
    else loading.value = true
    error.value = false
    try {
      const result = await fetchDashboard(locale.value)
      if (id === requestId) data.value = result // ignore answers to older requests
    } catch {
      if (id === requestId) error.value = true
    } finally {
      if (id === requestId) {
        loading.value = false
        refreshing.value = false
      }
    }
  }

  function onVisibility() {
    if (document.visibilityState === 'visible') load()
  }

  onMounted(async () => {
    load()
    // The timer always runs, but skips its turn while the live connection works
    timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && liveState.value !== 'connected') load()
    }, REFRESH_EVERY_MS)
    document.addEventListener('visibilitychange', onVisibility)
    if (REALTIME_ENABLED) stopListening = await listenPrivate('admin.dashboard', '.DashboardUpdated', () => load())
  })

  onBeforeUnmount(() => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    stopListening?.()
  })

  // Catch up on anything missed while the connection was down
  watch(liveState, (state, previous) => {
    if (state === 'connected' && previous === 'lost') load()
  })

  // Queue titles come from the server in the admin's language
  watch(locale, () => load())

  return { data, loading, refreshing, error, reload: load, liveState }
}
