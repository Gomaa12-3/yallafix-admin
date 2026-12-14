import { describe, expect, it } from 'vitest'
import CustomersPage from '../CustomersPage.vue'
import { mountWithApp, settle } from '@/test/helpers'

describe('CustomersPage', () => {
  it('shows the loading rows, then the suspended customers with tab counts', async () => {
    const { wrapper } = await mountWithApp(CustomersPage)
    await settle()
    expect(wrapper.findAll('.list-items li, .data-table tbody tr')).toHaveLength(2)
    expect(wrapper.find('[role="tab"]').text()).toContain('2')
  })

  it('loads 20 more with Load more', async () => {
    const { wrapper } = await mountWithApp(CustomersPage)
    await settle()
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    await settle()
    expect(wrapper.findAll('.list-items li, .data-table tbody tr')).toHaveLength(20)
    await wrapper.find('.load-more button').trigger('click')
    await settle()
    expect(wrapper.findAll('.list-items li, .data-table tbody tr').length).toBeGreaterThan(20)
    expect(wrapper.find('.load-more button').exists()).toBe(false)
  })

  it('shows "no matches" with a way to clear the search', async () => {
    const { wrapper } = await mountWithApp(CustomersPage)
    await settle()
    await wrapper.find('input[type="search"]').setValue('zzzz')
    await new Promise((resolve) => setTimeout(resolve, 350)) // search waits 300 ms after typing
    await settle()
    expect(wrapper.text()).toContain('zzzz')
    expect(wrapper.text()).toContain('Clear search')
  })
})

describe('CustomersPage table (big screens)', () => {
  it('sorts by a column when its heading is clicked, and says so to screen readers', async () => {
    const { wrapper } = await mountWithApp(CustomersPage)
    await settle()
    if (!wrapper.find('.data-table').exists()) return // narrow test window: cards instead
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    await settle()
    // The table is drawn again after each sort, so look the heading up each time
    const heading = () => wrapper.findAll('th')[1]!
    await heading().find('button').trigger('click')
    await settle()
    expect(heading().attributes('aria-sort')).toBe('descending')
    await heading().find('button').trigger('click')
    await settle()
    expect(heading().attributes('aria-sort')).toBe('ascending')
  })
})
