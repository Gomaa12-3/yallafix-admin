// Long lists are loaded 20 at a time. The server returns one page plus a cursor for
// the next page (null at the end) and, where tabs need them, the count per tab.
export const PAGE_SIZE = 20

export interface Page<T, C extends string = string> {
  items: T[]
  nextCursor: string | null
  counts: Partial<Record<C, number>>
}

// Mock only: cut a page out of a full list. The cursor is the position to continue from.
export function slicePage<T>(all: T[], cursor: string | null): { items: T[]; nextCursor: string | null } {
  const start = cursor ? Number(cursor) || 0 : 0
  const end = start + PAGE_SIZE
  return { items: all.slice(start, end), nextCursor: end < all.length ? String(end) : null }
}

// Mock only: how many items have each status
export function countBy<T, C extends string>(all: T[], key: (item: T) => C): Partial<Record<C, number>> {
  const counts: Partial<Record<C, number>> = {}
  for (const item of all) {
    const value = key(item)
    counts[value] = (counts[value] ?? 0) + 1
  }
  return counts
}
