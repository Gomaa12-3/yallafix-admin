import { ref, shallowRef, watch, type Ref } from 'vue'
import type { Page } from '@/api/paging'

// Runs a list that loads 20 at a time with "Load more".
// - Changing a filter starts again from the first page (typing in search waits 300 ms first).
// - An answer that arrives after the filters changed again is ignored, so the list never mixes.
export function usePagedList<T, F extends object, C extends string = string>(
  fetchPage: (filters: F, cursor: string | null) => Promise<Page<T, C>>,
  filters: F,
  options: { searchKey?: keyof F } = {},
) {
  const items = shallowRef<T[]>([]) as Ref<T[]>
  const counts = ref<Partial<Record<C, number>>>({}) as Ref<Partial<Record<C, number>>>
  const nextCursor = ref<string | null>(null)
  const loaded = ref(false) // first page arrived at least once
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref(false) // the first page failed
  const moreError = ref(false) // "Load more" failed; the items already shown stay
  let requestId = 0

  async function reload() {
    const id = ++requestId
    loading.value = true
    error.value = false
    moreError.value = false
    try {
      const page = await fetchPage({ ...filters }, null)
      if (id !== requestId) return
      items.value = page.items
      counts.value = page.counts
      nextCursor.value = page.nextCursor
      loaded.value = true
    } catch {
      if (id === requestId) error.value = true
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  async function loadMore() {
    if (!nextCursor.value || loadingMore.value || loading.value) return
    const id = requestId
    loadingMore.value = true
    moreError.value = false
    try {
      const page = await fetchPage({ ...filters }, nextCursor.value)
      if (id !== requestId) return
      items.value = [...items.value, ...page.items]
      counts.value = page.counts
      nextCursor.value = page.nextCursor
    } catch {
      if (id === requestId) moreError.value = true
    } finally {
      loadingMore.value = false
    }
  }

  let timer: number | undefined
  watch(
    () => ({ ...filters }),
    (now, before) => {
      window.clearTimeout(timer)
      const typed = options.searchKey && now[options.searchKey] !== before[options.searchKey]
      if (typed) timer = window.setTimeout(reload, 300)
      else reload()
    },
  )

  return { items, counts, nextCursor, loaded, loading, loadingMore, error, moreError, reload, loadMore }
}
