import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchNavCounts } from '@/api/nav'
import type { NavCounts } from '@/api/types'

// The menu numbers, shared by the layout and by any page that wants them fresh after a decision.
// A failed refresh keeps the last numbers: they are a hint, not data the admin acts on directly.
export const useNavCountsStore = defineStore('navCounts', () => {
  const counts = ref<NavCounts | null>(null)
  let pending: Promise<void> | null = null

  function refresh() {
    pending ??= fetchNavCounts()
      .then((value) => {
        counts.value = value
      })
      .catch(() => {})
      .finally(() => {
        pending = null
      })
    return pending
  }

  return { counts, refresh }
})
