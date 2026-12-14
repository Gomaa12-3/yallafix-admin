import { beforeEach, describe, expect, it, vi } from 'vitest'

// The device setting is faked with a matchMedia stub
function deviceDark(dark: boolean) {
  const listeners: ((e: { matches: boolean }) => void)[] = []
  const media = { matches: dark, addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => listeners.push(cb) }
  vi.stubGlobal('matchMedia', () => media)
  window.matchMedia = (() => media) as unknown as typeof window.matchMedia
  return (value: boolean) => {
    media.matches = value
    listeners.forEach((cb) => cb({ matches: value }))
  }
}

beforeEach(() => {
  vi.resetModules()
  delete document.documentElement.dataset.theme
})

describe('light and dark mode', () => {
  it('Auto follows the device, also when the device changes', async () => {
    const setDevice = deviceDark(true)
    const { initTheme, resolvedTheme } = await import('./theme')
    initTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
    setDevice(false)
    expect(resolvedTheme.value).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('a chosen theme wins over the device and is kept for next time', async () => {
    deviceDark(true)
    const { initTheme, setTheme } = await import('./theme')
    initTheme()
    setTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('yf-admin-theme')).toBe('light')
    setTheme('auto')
    expect(localStorage.getItem('yf-admin-theme')).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
