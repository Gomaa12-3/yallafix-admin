import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchDashboard } from '@/api/dashboard'
import type { DashboardData } from '@/api/types'

const REFRESH_EVERY_MS = 60_000

// Loads the dashboard and refreshes it every minute while the tab is open.
// Later, Laravel Echo will push changes live; this polling stays as the backup.
export function useDashboard() {
  const { locale } = useI18n()
  const data = ref<DashboardData | null>(null)
  const loading = ref(true) // first load
  const refreshing = ref(false) // later reloads (keep old data on screen)
  const error = ref(false)
  let timer: number | undefined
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

  onMounted(() => {
    load()
    timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, REFRESH_EVERY_MS)
    document.addEventListener('visibilitychange', onVisibility)
  })

  onBeforeUnmount(() => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibility)
  })

  // Queue titles come from the server in the admin's language
  watch(locale, () => load())

  return { data, loading, refreshing, error, reload: load }
}
