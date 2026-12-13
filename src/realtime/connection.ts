// Live updates through Laravel Echo + Reverb (project standard: real-time with a fallback).
// Switched on only when VITE_REVERB_APP_KEY is set and the real API is used.
// Until then, or whenever the connection drops, pages fall back to refreshing on a timer.
import { ref } from 'vue'
import type Echo from 'laravel-echo'
import { getToken, USE_MOCK } from '@/api/http'

export type LiveState = 'off' | 'connecting' | 'connected' | 'lost'

// 'off' = live updates not configured; 'lost' = configured but not connected right now
export const liveState = ref<LiveState>('off')

const env = import.meta.env
export const REALTIME_ENABLED = !USE_MOCK && !!env.VITE_REVERB_APP_KEY

let echo: Echo<'reverb'> | null = null
let starting: Promise<Echo<'reverb'> | null> | null = null

async function start(): Promise<Echo<'reverb'> | null> {
  if (!REALTIME_ENABLED) return null
  if (echo) return echo
  if (starting) return starting
  starting = (async () => {
    try {
      liveState.value = 'connecting'
      // Loaded only when needed, so the app stays small while live updates are off
      const [{ default: EchoClass }, { default: Pusher }] = await Promise.all([import('laravel-echo'), import('pusher-js')])
      ;(window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher
      const scheme = env.VITE_REVERB_SCHEME ?? 'https'
      echo = new EchoClass({
        broadcaster: 'reverb',
        key: env.VITE_REVERB_APP_KEY,
        wsHost: env.VITE_REVERB_HOST ?? window.location.hostname,
        wsPort: Number(env.VITE_REVERB_PORT ?? 80),
        wssPort: Number(env.VITE_REVERB_PORT ?? 443),
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        // Private channels are authorised by the API with the admin's token
        authEndpoint: env.VITE_REVERB_AUTH_URL ?? `${env.VITE_API_URL ?? 'http://localhost:8000/api'}/broadcasting/auth`,
        auth: { headers: { Authorization: `Bearer ${getToken() ?? ''}` } },
      })
      // Pusher reconnects by itself; we only mirror its state for the screen
      echo.connector.pusher.connection.bind('state_change', (states: { current: string }) => {
        liveState.value = states.current === 'connected' ? 'connected' : states.current === 'connecting' || states.current === 'initialized' ? 'connecting' : 'lost'
      })
      return echo
    } catch {
      liveState.value = 'lost'
      return null
    } finally {
      starting = null
    }
  })()
  return starting
}

// Listen to one event on a private channel. Returns a function that stops listening.
// Channel and event names must match the Backend project, e.g. channel "admin.dashboard", event ".DashboardUpdated".
export async function listenPrivate(channel: string, event: string, callback: (payload: unknown) => void): Promise<() => void> {
  const connection = await start()
  if (!connection) return () => {}
  connection.private(channel).listen(event, callback)
  return () => connection.private(channel).stopListening(event, callback)
}

// Called on logout so the next admin gets a fresh, correctly authorised connection
export function disconnect() {
  echo?.disconnect()
  echo = null
  liveState.value = REALTIME_ENABLED ? 'lost' : 'off'
}
