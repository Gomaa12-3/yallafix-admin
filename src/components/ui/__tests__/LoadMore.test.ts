import { describe, expect, it } from 'vitest'
import LoadMore from '../LoadMore.vue'
import { mountWithApp } from '@/test/helpers'

describe('LoadMore', () => {
  it('is hidden when the whole list fit on one page', async () => {
    const { wrapper } = await mountWithApp(LoadMore, { props: { hasMore: false, busy: false, shown: 7 } })
    expect(wrapper.find('.load-more').exists()).toBe(false)
  })

  it('shows the button while there is more, and asks for it', async () => {
    const { wrapper } = await mountWithApp(LoadMore, { props: { hasMore: true, busy: false, shown: 20 } })
    expect(wrapper.text()).toContain('Showing 20')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('more')).toHaveLength(1)
  })

  it('says "That’s everything" at the end of a long list', async () => {
    const { wrapper } = await mountWithApp(LoadMore, { props: { hasMore: false, busy: false, shown: 31 } })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain('That’s everything.')
  })

  it('disables the button while loading and shows an error if it failed', async () => {
    const { wrapper } = await mountWithApp(LoadMore, { props: { hasMore: true, busy: true, failed: true, shown: 20 } })
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })
})
