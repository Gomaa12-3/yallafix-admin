import { describe, expect, it } from 'vitest'
import { countBy, PAGE_SIZE, slicePage } from './paging'

describe('slicePage', () => {
  const all = Array.from({ length: 45 }, (_, i) => i)

  it('returns the first page and a cursor', () => {
    const page = slicePage(all, null)
    expect(page.items).toHaveLength(PAGE_SIZE)
    expect(page.items[0]).toBe(0)
    expect(page.nextCursor).toBe('20')
  })

  it('continues from the cursor and ends with null', () => {
    const second = slicePage(all, '20')
    expect(second.items[0]).toBe(20)
    const third = slicePage(all, second.nextCursor)
    expect(third.items).toHaveLength(5)
    expect(third.nextCursor).toBeNull()
  })

  it('handles an empty list', () => {
    expect(slicePage([], null)).toEqual({ items: [], nextCursor: null })
  })
})

describe('countBy', () => {
  it('counts items per value', () => {
    expect(countBy(['a', 'b', 'a'], (x) => x)).toEqual({ a: 2, b: 1 })
  })
})
