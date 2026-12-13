import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

// Inactivity logout (PRM-11, UC-AU06).
// The time limit comes from the server (AdminUser.idleTimeoutMinutes); the server
// also expires the token on its side, this only makes it visible and safe on screen.
// The last activity time is shared through localStorage, so working in one tab
// keeps the other tabs logged in too.
const KEY = 'yf-admin-last-active'
const WARN_SECONDS = 60

function readLast(): number {
  try {
    const value = Number(localStorage.getItem(KEY))
    return Number.isFinite(value) && value > 0 ? value : Date.now()
  } catch {
    return Date.now()
  }
}
function writeLast(time: number) {
  try {
    localStorage.setItem(KEY, String(time))
  } catch {
    // Storage blocked: this tab still tracks its own activity below
  }
}

export function useIdleLogout(minutes: Ref<number>, onTimeout: () => void) {
  const warning = ref(false)
  const secondsLeft = ref(WARN_SECONDS)
  let last = Date.now()
  let lastWrite = 0
  let timer: number | undefined

  function activity() {
    if (warning.value) return // while the warning shows, only "Stay logged in" counts
    last = Date.now()
    if (last - lastWrite > 5000) {
      lastWrite = last
      writeLast(last)
    }
  }

  function stay() {
    warning.value = false
    lastWrite = 0
    activity()
  }

  function tick() {
    last = Math.max(last, readLast())
    const remaining = Math.round((last + minutes.value * 60_000 - Date.now()) / 1000)
    if (remaining <= 0) {
      warning.value = false
      stop()
      onTimeout()
      return
    }
    // Another tab was used: hide the warning here as well
    warning.value = remaining <= WARN_SECONDS
    secondsLeft.value = Math.min(remaining, WARN_SECONDS)
  }

  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
  function start() {
    writeLast(Date.now())
    last = Date.now()
    for (const name of events) window.addEventListener(name, activity, { passive: true })
    // Timers slow down in background tabs, so also check as soon as the tab is shown again
    document.addEventListener('visibilitychange', tick)
    timer = window.setInterval(tick, 1000)
  }
  function stop() {
    for (const name of events) window.removeEventListener(name, activity)
    document.removeEventListener('visibilitychange', tick)
    window.clearInterval(timer)
  }

  onMounted(start)
  onBeforeUnmount(stop)
  return { warning, secondsLeft, stay }
}
