import { defineStore } from 'pinia'
import { ref } from 'vue'

// Short messages at the bottom of the screen, e.g. "Provider approved".
export interface Toast {
  id: number
  tone: 'success' | 'error'
  text: string
}

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([])
  let nextId = 1

  function show(text: string, tone: Toast['tone'] = 'success') {
    const id = nextId++
    toasts.value.push({ id, tone, text })
    window.setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4000)
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  return { toasts, show, dismiss }
})
