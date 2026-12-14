import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import ConfirmDialog from '../ConfirmDialog.vue'
import { mountWithApp } from '@/test/helpers'

const base = { open: true, title: 'Suspend provider?', confirmLabel: 'Suspend' }
const confirmButton = (w: Awaited<ReturnType<typeof mountWithApp>>['wrapper']) => w.findAll('footer button').at(-1)!

describe('ConfirmDialog', () => {
  it('needs a reason of at least 5 letters before confirming', async () => {
    const { wrapper } = await mountWithApp(ConfirmDialog, { props: { ...base, requireReason: true } })
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.find('.field-error').exists()).toBe(true)
    expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true')

    await wrapper.find('textarea').setValue('  Repeated no-shows  ')
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toEqual([['Repeated no-shows']])
  })

  it('for permanent actions, the name must be typed exactly', async () => {
    const { wrapper } = await mountWithApp(ConfirmDialog, { props: { ...base, typeToConfirm: 'Rania Mostafa' } })
    await wrapper.find('input.type-input').setValue('rania')
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await wrapper.find('input.type-input').setValue('Rania Mostafa')
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('confirms with no extra checks when none are asked for', async () => {
    const { wrapper } = await mountWithApp(ConfirmDialog, { props: base })
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('the page can block confirming (canConfirm false)', async () => {
    const { wrapper } = await mountWithApp(ConfirmDialog, { props: { ...base, canConfirm: false } })
    await confirmButton(wrapper).trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('disables the button while saving', async () => {
    const { wrapper } = await mountWithApp(ConfirmDialog, { props: { ...base, busy: true } })
    expect(confirmButton(wrapper).attributes('disabled')).toBeDefined()
    expect(confirmButton(wrapper).text()).toBe('Working…')
  })

  it('two dialogs on one page never share field ids', async () => {
    const Page = defineComponent({
      components: { ConfirmDialog },
      template: `<div>
        <ConfirmDialog :open="true" title="A" confirm-label="A" require-reason />
        <ConfirmDialog :open="true" title="B" confirm-label="B" require-reason />
      </div>`,
    })
    const { wrapper } = await mountWithApp(Page)
    const ids = wrapper.findAll('textarea').map((t) => t.attributes('id'))
    expect(new Set(ids).size).toBe(2)
    expect(wrapper.findAll('label').map((l) => l.attributes('for'))).toEqual(ids)
  })
})
