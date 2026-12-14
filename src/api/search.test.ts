import { describe, expect, it } from 'vitest'
import { quickSearch } from './search'

describe('quick search', () => {
  it('finds a request by its number, with or without #', async () => {
    expect((await quickSearch('1042')).requests[0]!.ref).toBe('#1042')
    expect((await quickSearch('#1042')).requests[0]!.ref).toBe('#1042')
  })

  it('finds providers and customers by name or city, at most 5 each', async () => {
    const found = await quickSearch('cairo')
    expect(found.providers.length).toBeLessThanOrEqual(5)
    expect(found.customers.length).toBe(5)
    expect((await quickSearch('salma')).providers.map((p) => p.name)).toEqual(['Salma Tarek'])
  })
})
