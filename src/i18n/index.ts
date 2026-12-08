import { createI18n } from 'vue-i18n'
import en from './en'
import ar from './ar'

export type AppLocale = 'en' | 'ar'

const STORAGE_KEY = 'yf-admin-locale'

function savedLocale(): AppLocale {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'ar' || value === 'en' ? value : 'en'
  } catch {
    return 'en'
  }
}

export const i18n = createI18n({
  legacy: false,
  locale: savedLocale(),
  fallbackLocale: 'en',
  messages: { en, ar },
})

// Sets the page language and direction (Arabic = right to left)
export function applyLocale(locale: AppLocale) {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // Private mode: the choice just won't be remembered
  }
}
