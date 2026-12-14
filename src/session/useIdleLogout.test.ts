import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useIdleLogout } from './useIdleLogout'

// Mount the composable inside a tiny component, with a fake clock.
// Every test unmounts its component, so an old one can't act like "another tab".
const mounted: { unmount: () => void }[] = []
function setup(minutes = 30) {
  const onTimeout = vi.fn()
  let api!: ReturnType<typeof useIdleLogout>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useIdleLogout(ref(minutes), onTimeout)
        return () => h('div')
      },
    }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return { api, onTimeout, wrapper }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-14T10:00:00Z'))
})
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  vi.useRealTimers()
})

describe('inactivity logout (PRM-11)', () => {
  it('shows the warning for the last minute only', () => {
    const { api } = setup(30)
    vi.advanceTimersByTime(28 * 60_000)
    expect(api.warning.value).toBe(false)
    vi.advanceTimersByTime(60_000 + 1_000)
    expect(api.warning.value).toBe(true)
    expect(api.secondsLeft.value).toBeLessThanOrEqual(60)
  })

  it('logs out when the time runs out', () => {
    const { onTimeout } = setup(30)
    vi.advanceTimersByTime(30 * 60_000 + 1_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('clicking or typing restarts the clock', () => {
    const { api, onTimeout } = setup(30)
    vi.advanceTimersByTime(20 * 60_000)
    window.dispatchEvent(new Event('keydown'))
    vi.advanceTimersByTime(20 * 60_000)
    expect(onTimeout).not.toHaveBeenCalled()
    expect(api.warning.value).toBe(false)
  })

  it('"Stay logged in" hides the warning and restarts the clock', () => {
    const { api, onTimeout } = setup(30)
    vi.advanceTimersByTime(29 * 60_000 + 10_000)
    expect(api.warning.value).toBe(true)
    api.stay()
    vi.advanceTimersByTime(2_000)
    expect(api.warning.value).toBe(false)
    vi.advanceTimersByTime(20 * 60_000)
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('moving the mouse while the warning shows does not dismiss it', () => {
    const { api } = setup(30)
    vi.advanceTimersByTime(29 * 60_000 + 10_000)
    window.dispatchEvent(new Event('pointerdown'))
    vi.advanceTimersByTime(1_000)
    expect(api.warning.value).toBe(true)
  })

  it('activity in another tab keeps this tab logged in', () => {
    const { api, onTimeout } = setup(30)
    vi.advanceTimersByTime(29 * 60_000 + 10_000)
    expect(api.warning.value).toBe(true)
    localStorage.setItem('yf-admin-last-active', String(Date.now())) // the other tab writes this
    vi.advanceTimersByTime(1_000)
    expect(api.warning.value).toBe(false)
    vi.advanceTimersByTime(5 * 60_000)
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('stops checking after the page closes', () => {
    const { onTimeout, wrapper } = setup(30)
    wrapper.unmount()
    vi.advanceTimersByTime(40 * 60_000)
    expect(onTimeout).not.toHaveBeenCalled()
  })
})
