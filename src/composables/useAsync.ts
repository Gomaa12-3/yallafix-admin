import { ref, shallowRef } from 'vue'
import { ApiError } from '@/api/http'

// Runs a server call and keeps track of loading and error, so every page
// can show its loading, error, empty and success states the same way.
// errorStatus is the HTTP code (404 = not found, 0 = no connection).
export function useAsync<T>(load: () => Promise<T>) {
  const data = shallowRef<T | null>(null)
  const loading = ref(false)
  const error = ref(false)
  const errorStatus = ref<number | null>(null)
  let requestId = 0

  async function run() {
    const id = ++requestId
    loading.value = true
    error.value = false
    errorStatus.value = null
    try {
      const result = await load()
      if (id === requestId) data.value = result // ignore answers to older calls
    } catch (failure) {
      if (id === requestId) {
        error.value = true
        errorStatus.value = failure instanceof ApiError ? failure.status : null
      }
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  return { data, loading, error, errorStatus, run }
}
