// Small helpers shared by the component tests.
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { mount, flushPromises, type ComponentMountingOptions } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Component } from 'vue'
import en from '@/i18n/en'

export function testI18n() {
  return createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en } })
}

// A router with the real route names but empty pages, so RouterLink and query params work
export function testRouter() {
  const Empty = { template: '<div />' }
  const names = ['dashboard', 'login', 'providerDetail', 'customerDetail', 'requests', 'requestDetail', 'reviews', 'rules', 'activity', 'applications', 'reports', 'cancellations']
  return createRouter({
    history: createMemoryHistory(),
    routes: names.map((name) => ({ name, path: name === 'dashboard' ? '/' : `/${name}/:id?`, component: Empty })),
  })
}

export async function mountWithApp<T extends Component>(component: T, options: ComponentMountingOptions<T> = {} as ComponentMountingOptions<T>) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = testRouter()
  await router.push('/')
  await router.isReady()
  const wrapper = mount(component, {
    ...options,
    attachTo: document.body,
    global: { plugins: [pinia, testI18n(), router], ...(options.global ?? {}) },
  } as ComponentMountingOptions<T>)
  await flushPromises()
  return { wrapper, router }
}

// Wait for mock API calls (they resolve on the next timer tick in tests)
export async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  await flushPromises()
}
