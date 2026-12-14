import { describe, expect, it } from 'vitest'
import LoginPage from '../LoginPage.vue'
import { mountWithApp, settle } from '@/test/helpers'
import { useAuthStore } from '@/stores/auth'

describe('LoginPage', () => {
  it('checks the fields before calling the server', async () => {
    const { wrapper } = await mountWithApp(LoginPage)
    await wrapper.find('form').trigger('submit')
    expect(wrapper.find('#email-error').text()).toBe('Enter your email.')
    expect(wrapper.find('#password-error').exists()).toBe(true)
    await wrapper.find('#email').setValue('not-an-email')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.find('#email-error').exists()).toBe(true)
  })

  it('a customer account is refused with a clear message', async () => {
    const { wrapper } = await mountWithApp(LoginPage)
    await wrapper.find('#email').setValue('customer@yallafix.test')
    await wrapper.find('#password').setValue('Password123!')
    await wrapper.find('form').trigger('submit')
    await settle()
    expect(wrapper.find('[role="alert"]').text()).toMatch(/admin/i)
    expect((wrapper.find('#password').element as HTMLInputElement).value).toBe('')
  })

  it('logs in and goes to the page the admin asked for', async () => {
    const { wrapper, router } = await mountWithApp(LoginPage)
    await router.replace({ name: 'login', query: { redirect: '/reviews' } })
    await wrapper.find('#email').setValue('admin@yallafix.test')
    await wrapper.find('#password').setValue('Password123!')
    await wrapper.find('form').trigger('submit')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/reviews')
  })

  it('never redirects to another website', async () => {
    const { wrapper, router } = await mountWithApp(LoginPage)
    await router.replace({ name: 'login', query: { redirect: '//evil.example' } })
    await wrapper.find('#email').setValue('admin@yallafix.test')
    await wrapper.find('#password').setValue('Password123!')
    await wrapper.find('form').trigger('submit')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/')
  })

  it.each([
    ['idle', 'period without activity'],
    ['notAdmin', 'admin access was removed'],
    ['expired', 'session expired'],
  ] as const)('explains why the session ended (%s)', async (reason, text) => {
    const { wrapper } = await mountWithApp(LoginPage)
    useAuthStore().endReason = reason
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.notice').text()).toContain(text)
  })
})
