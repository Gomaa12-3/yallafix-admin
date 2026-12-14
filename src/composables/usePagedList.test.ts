import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import type { Page } from '@/api/paging'
import { usePagedList } from './usePagedList'

type Filters = { status: string; search: string }

// A fake server: 45 items per status, answers when we say so
function fakeServer() {
  const calls: { filters: Filters; cursor: string | null; resolve: (page: Page<string>) => void; reject: (e: unknown) => void }[] = []
  const fetchPage = (filters: Filters, cursor: string | null) =>
    new Promise<Page<string>>((resolve, reject) => {
      calls.push({ filters, cursor, resolve, reject })
    })
  const answer = (index: number) => {
    const call = calls[index]!
    const start = Number(call.cursor ?? 0)
    const items = Array.from({ length: Math.min(20, 45 - start) }, (_, i) => `${call.filters.status}-${start + i}`)
    call.resolve({ items, nextCursor: start + 20 < 45 ? String(start + 20) : null, counts: { active: 45 } })
  }
  return { calls, fetchPage, answer }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('usePagedList', () => {
  it('loads the first page, then appends with Load more', async () => {
    const server = fakeServer()
    const filters = reactive<Filters>({ status: 'active', search: '' })
    const list = usePagedList(server.fetchPage, filters)
    list.reload()
    expect(list.loading.value).toBe(true)
    server.answer(0)
    await flushPromises()
    expect(list.items.value).toHaveLength(20)
    expect(list.counts.value).toEqual({ active: 45 })

    list.loadMore()
    server.answer(1)
    await flushPromises()
    expect(list.items.value).toHaveLength(40)
    list.loadMore()
    server.answer(2)
    await flushPromises()
    expect(list.items.value).toHaveLength(45)
    expect(list.nextCursor.value).toBeNull()
  })

  it('starts again from page 1 when a filter changes', async () => {
    const server = fakeServer()
    const filters = reactive<Filters>({ status: 'active', search: '' })
    const list = usePagedList(server.fetchPage, filters)
    list.reload()
    server.answer(0)
    await flushPromises()
    filters.status = 'suspended'
    await nextTick()
    expect(server.calls[1]!.cursor).toBeNull()
    server.answer(1)
    await flushPromises()
    expect(list.items.value[0]).toBe('suspended-0')
  })

  it('ignores an old answer that arrives after the filter changed', async () => {
    const server = fakeServer()
    const filters = reactive<Filters>({ status: 'active', search: '' })
    const list = usePagedList(server.fetchPage, filters)
    list.reload() // call 0: active
    filters.status = 'removed'
    await nextTick() // call 1: removed
    server.answer(1)
    await flushPromises()
    server.answer(0) // the slow, old answer
    await flushPromises()
    expect(list.items.value[0]).toBe('removed-0')
  })

  it('waits 300 ms after typing before searching', async () => {
    vi.useFakeTimers()
    const server = fakeServer()
    const filters = reactive<Filters>({ status: 'active', search: '' })
    usePagedList(server.fetchPage, filters, { searchKey: 'search' })
    filters.search = 'k'
    await nextTick()
    filters.search = 'ka'
    await nextTick()
    filters.search = 'kar'
    await nextTick()
    expect(server.calls).toHaveLength(0)
    vi.advanceTimersByTime(300)
    expect(server.calls).toHaveLength(1)
    expect(server.calls[0]!.filters.search).toBe('kar')
  })

  it('keeps the shown items when Load more fails', async () => {
    const server = fakeServer()
    const filters = reactive<Filters>({ status: 'active', search: '' })
    const list = usePagedList(server.fetchPage, filters)
    list.reload()
    server.answer(0)
    await flushPromises()
    list.loadMore()
    server.calls[1]!.reject(new Error('offline'))
    await flushPromises()
    expect(list.items.value).toHaveLength(20)
    expect(list.moreError.value).toBe(true)
    expect(list.error.value).toBe(false)
  })

  it('shows an error when the first page fails', async () => {
    const server = fakeServer()
    const list = usePagedList(server.fetchPage, reactive<Filters>({ status: 'active', search: '' }))
    list.reload()
    server.calls[0]!.reject(new Error('500'))
    await flushPromises()
    expect(list.error.value).toBe(true)
    expect(list.loading.value).toBe(false)
  })
})
