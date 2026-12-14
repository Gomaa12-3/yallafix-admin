import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { i18n, applyLocale, type AppLocale } from './i18n'
import { useAuthStore } from './stores/auth'
import { initTheme } from './theme'
// Fonts are bundled with the app (no Google link needed): Geist for English,
// IBM Plex Sans Arabic for Arabic, Geist Mono for numbers
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import './styles/base.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(i18n)
app.use(router)

// Set language and direction (RTL for Arabic) before the first screen shows
applyLocale(i18n.global.locale.value as AppLocale)
initTheme()

// When the server says the token is no longer valid, log out and go to the login page
// When admin rights were removed, log out with a clear message (no redirect back: they can't use it)
function endSession(reason: 'expired' | 'notAdmin') {
  const auth = useAuthStore(pinia)
  if (!auth.token) return
  auth.expire(reason)
  const current = router.currentRoute.value
  if (current.name !== 'login') {
    router.replace({ name: 'login', query: reason === 'expired' ? { redirect: current.fullPath } : {} })
  }
}
window.addEventListener('yf:unauthorized', () => endSession('expired'))
window.addEventListener('yf:not-admin', () => endSession('notAdmin'))

app.mount('#app')
