import { ref } from 'vue'

// Light or dark look. "auto" follows the device setting and changes with it.
// The choice is kept in this browser only (it's a personal preference, not account data).
// index.html applies the saved choice before the page is drawn, so there is no white flash.
export type ThemeChoice = 'auto' | 'light' | 'dark'

const KEY = 'yf-admin-theme'
const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null

function saved(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'auto'
  } catch {
    return 'auto'
  }
}

export const themeChoice = ref<ThemeChoice>(saved())
export const resolvedTheme = ref<'light' | 'dark'>('light')

function apply() {
  resolvedTheme.value = themeChoice.value === 'auto' ? (media?.matches ? 'dark' : 'light') : themeChoice.value
  document.documentElement.dataset.theme = resolvedTheme.value
}

export function setTheme(choice: ThemeChoice) {
  themeChoice.value = choice
  try {
    if (choice === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    // Storage blocked: the choice lasts until the page is closed
  }
  apply()
}

export function initTheme() {
  apply()
  media?.addEventListener('change', () => {
    if (themeChoice.value === 'auto') apply()
  })
}
