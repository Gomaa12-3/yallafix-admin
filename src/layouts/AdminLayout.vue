<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import LanguageSwitch from '@/components/ui/LanguageSwitch.vue'
import ThemeSwitch from '@/components/ui/ThemeSwitch.vue'
import ToastStack from '@/components/ui/ToastStack.vue'
import { navGroups } from './navItems'
import { useNavCountsStore } from '@/stores/navCounts'
import { useToastStore } from '@/stores/toast'
import IdleWarning from './IdleWarning.vue'
import QuickSearch from './QuickSearch.vue'
import { useIdleLogout } from '@/session/useIdleLogout'

// Layout for every admin page: sidebar on big screens, slide-in menu on phones.
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const menuOpen = ref(false)
const loggingOut = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

async function openMenu() {
  menuOpen.value = true
  await nextTick()
  closeButton.value?.focus()
}

function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}

// Close the phone menu after choosing a page
watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

// Menu numbers: fresh on every page change, every minute, and after every decision
// (each decision shows a success message, so a new message means something changed)
const navCounts = useNavCountsStore()
const toasts = useToastStore()
watch(() => route.name, () => navCounts.refresh(), { immediate: true })
watch(
  () => toasts.toasts.filter((toast) => toast.tone === 'success').length,
  (now, before) => {
    if (now > before) navCounts.refresh()
  },
)
let countsTimer: number | undefined
onMounted(() => {
  countsTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible') navCounts.refresh()
  }, 60_000)
})
onBeforeUnmount(() => window.clearInterval(countsTimer))
const countOf = (key: string | undefined) => (key && navCounts.counts ? navCounts.counts[key as keyof typeof navCounts.counts] : 0)

// Ctrl+K (Cmd+K on Mac) opens quick search from anywhere
const searchOpen = ref(false)
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
function openSearch() {
  menuOpen.value = false
  searchOpen.value = true
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenu()
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (searchOpen.value) searchOpen.value = false
    else openSearch()
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

// Inactivity logout (PRM-11): warn for the last minute, then log out
const idleMinutes = computed(() => auth.user?.idleTimeoutMinutes ?? 30)
const idle = useIdleLogout(idleMinutes, async () => {
  const from = route.fullPath
  await auth.idleLogout()
  router.replace({ name: 'login', query: { redirect: from } })
})

async function logout() {
  loggingOut.value = true
  await auth.logout()
  loggingOut.value = false
  router.replace({ name: 'login' })
}
</script>

<template>
  <a class="skip" href="#main">{{ t('app.skipToContent') }}</a>

  <div class="shell">
    <!-- Phone top bar -->
    <header class="mobile-bar">
      <button ref="menuButton" type="button" class="btn btn-ghost icon-btn" :aria-label="t('nav.openMenu')" :aria-expanded="menuOpen" aria-controls="sidebar" @click="openMenu">
        <AppIcon name="menu" />
      </button>
      <BrandLogo show-admin />
      <div class="bar-actions">
        <button type="button" class="btn btn-ghost icon-btn" :aria-label="t('search.open')" @click="openSearch">
          <AppIcon name="search" />
        </button>
        <LanguageSwitch />
      </div>
    </header>

    <div v-if="menuOpen" class="backdrop" aria-hidden="true" @click="closeMenu" />

    <aside id="sidebar" class="sidebar" :class="{ open: menuOpen }">
      <div class="sidebar-head">
        <BrandLogo show-admin />
        <button ref="closeButton" type="button" class="btn btn-ghost icon-btn close" :aria-label="t('nav.closeMenu')" @click="closeMenu">
          <AppIcon name="close" />
        </button>
      </div>

      <button type="button" class="search-btn" :aria-label="t('search.open')" aria-keyshortcuts="Control+K Meta+K" @click="openSearch">
        <AppIcon name="search" :size="18" />
        <span class="search-label" aria-hidden="true">{{ t('search.button') }}</span>
        <kbd aria-hidden="true">{{ isMac ? '⌘' : 'Ctrl' }} K</kbd>
      </button>

      <nav :aria-label="t('nav.mainNav')">
        <div v-for="group in navGroups" :key="group.key" class="group">
          <p :id="`nav-${group.key}`" class="group-label">{{ t(group.labelKey) }}</p>
          <ul :aria-labelledby="`nav-${group.key}`">
            <li v-for="item in group.items" :key="item.name">
              <RouterLink :to="{ name: item.name }" class="nav-link" :class="{ active: route.meta.section === item.name }" :aria-current="route.meta.section === item.name ? 'page' : undefined">
                <AppIcon :name="item.icon" />
                <span class="label" :title="t(item.labelKey)">{{ t(item.labelKey) }}</span>
                <template v-if="countOf(item.count) > 0">
                  <span class="count num" aria-hidden="true">{{ countOf(item.count) > 99 ? '99+' : countOf(item.count) }}</span>
                  <span class="sr-only">{{ t('nav.waiting', { n: countOf(item.count) }, countOf(item.count)) }}</span>
                </template>
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>

      <div class="sidebar-foot">
        <div class="prefs">
          <span class="desktop-only"><LanguageSwitch /></span>
          <ThemeSwitch />
        </div>
        <!-- One compact row, so the whole menu fits on a laptop screen without scrolling -->
        <div class="me">
          <p v-if="auth.user" class="who">
            <span class="who-name">{{ auth.user.name }}</span>
            <span class="who-mail">{{ auth.user.email }}</span>
          </p>
          <button type="button" class="btn btn-ghost icon-btn logout" :disabled="loggingOut" :aria-label="t('nav.logout')" :title="t('nav.logout')" @click="logout">
            <AppIcon name="logout" />
          </button>
        </div>
      </div>
    </aside>

    <main id="main" class="main" tabindex="-1">
      <RouterView />
    </main>
    <QuickSearch :open="searchOpen" @close="searchOpen = false" />
    <IdleWarning :open="idle.warning.value" :seconds="idle.secondsLeft.value" @stay="idle.stay" @logout="logout" />
  <ToastStack />
  </div>
</template>

<style scoped>
.skip {
  position: absolute;
  inset-inline-start: 8px;
  top: -60px;
  z-index: 100;
  padding: 10px 14px;
  background: var(--action);
  color: var(--on-action);
  border-radius: var(--radius);
}
.skip:focus {
  top: 8px;
}

.shell {
  min-height: 100vh;
}

/* Phone first: top bar + slide-in menu */
.mobile-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.icon-btn {
  width: 44px;
  padding: 0;
}

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgba(20, 14, 10, 0.45);
}

.sidebar {
  position: fixed;
  top: 0;
  bottom: 0;
  inset-inline-start: 0;
  z-index: 40;
  width: min(280px, 85vw);
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-inline-end: 1px solid var(--border);
  transform: translateX(-105%);
  transition: transform var(--dur-base) var(--ease-out);
  visibility: hidden;
}
[dir='rtl'] .sidebar {
  transform: translateX(105%);
}
.sidebar.open,
[dir='rtl'] .sidebar.open {
  transform: translateX(0);
  visibility: visible;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
}

nav {
  flex: 1;
  overflow-y: auto;
  padding: 0 10px;
}
nav ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr); /* long labels shrink instead of pushing the numbers out */
  gap: 1px;
}
.group + .group {
  margin-top: 6px;
}
.group-label {
  margin: 0;
  padding: 4px 12px 2px;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-faint);
}
[dir='rtl'] .group-label {
  letter-spacing: 0;
  font-size: 12px;
}
.nav-link .label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* Waiting items: a quiet pill, so a long menu doesn't shout */
.count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text);
  font-size: 12px;
  font-weight: 650;
  text-align: center;
}
.nav-link.active .count {
  background: var(--select);
  color: var(--on-select);
}
.nav-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: var(--radius);
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 550;
  font-size: 15px;
  transition:
    background-color var(--dur-fast) ease,
    color var(--dur-fast) ease;
}
/* Bigger touch targets in the phone menu */
@media (max-width: 1023px) {
  .nav-link {
    min-height: 44px;
  }
}
.nav-link:hover {
  background: var(--surface-muted);
  color: var(--text);
}
.nav-link:active {
  transform: scale(0.99);
}
.nav-link.active {
  background: var(--select-soft);
  color: var(--select);
  font-weight: 650;
}
/* Small bar on the reading-start side of the current page */
.nav-link.active::before {
  content: '';
  position: absolute;
  inset-inline-start: -10px;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--select);
}
[dir='rtl'] .nav-link.active::before {
  border-radius: 3px 0 0 3px;
}

.sidebar-foot {
  display: grid;
  gap: 4px;
  padding: 8px 12px 12px;
  border-top: 1px solid var(--border);
}
.me {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-inline-start: 4px;
}
.who {
  display: grid;
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 14px;
}
.who-name {
  font-weight: 700;
}
.who-mail {
  color: var(--text-muted);
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.logout {
  flex: none;
}
.desktop-only {
  display: none;
}
.bar-actions {
  display: flex;
  align-items: center;
}
.search-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 10px 10px;
  min-height: 40px;
  padding: 0 10px 0 12px;
  border: 1px solid var(--control-border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text-muted);
  font: inherit;
  font-size: 14px;
  text-align: start;
  cursor: pointer;
}
.search-btn:hover {
  border-color: var(--text-faint);
  color: var(--text);
}
.search-label {
  flex: 1;
}
/* Phones have no keyboard shortcut to show */
@media (max-width: 1023px) {
  .search-btn kbd {
    display: none;
  }
}
.search-btn kbd {
  padding: 0 6px;
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  background: var(--surface-muted);
  font: 600 11px/1.6 var(--font);
  color: var(--text-muted);
}
.prefs {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}

.main {
  padding: 16px;
  outline: none;
}

/* Big screens: sidebar always visible */
@media (min-width: 960px) {
  .mobile-bar,
  .backdrop,
  .close {
    display: none;
  }
  .desktop-only {
    display: block;
  }
  .sidebar,
  [dir='rtl'] .sidebar {
    transform: none;
    visibility: visible;
    transition: none;
    width: 264px;
  }
  .main {
    margin-inline-start: 264px;
    padding: 28px 32px;
    max-width: 1280px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sidebar {
    transition: none;
  }
}
</style>
