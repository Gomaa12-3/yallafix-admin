import { test as base, expect, type Page } from '@playwright/test'

// Every test opens the app logged in as the test admin, in English, unless it says otherwise.
// Errors in the browser console fail the test, so hidden problems are caught too.
// The app keeps its test data in memory, so each page.goto starts from fresh data.

// A tiny grey picture used instead of internet photos, so tests also work offline
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

type Options = { appLocale: 'en' | 'ar'; loggedIn: boolean }

export const test = base.extend<Options & { consoleErrors: string[] }>({
  appLocale: ['en', { option: true }],
  loggedIn: [true, { option: true }],
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('Failed to load resource')) errors.push(message.text())
    })
    await use(errors)
    expect(errors, 'errors in the browser console').toEqual([])
  },
  page: async ({ page, appLocale, loggedIn }, use) => {
    await page.route('**/picsum.photos/**', (route) => route.fulfill({ body: PIXEL, contentType: 'image/png' }))
    await page.addInitScript(
      ([lang, withToken]) => {
        localStorage.setItem('yf-admin-locale', lang as string)
        if (withToken && !sessionStorage.getItem('yf-test-started')) {
          // Only on the first load, so a logout inside the test sticks
          sessionStorage.setItem('yf-test-started', '1')
          localStorage.setItem('yf-admin-token', 'mock-admin-token')
        }
      },
      [appLocale, loggedIn] as const,
    )
    await use(page)
  },
})

export { expect }

// The newest toast message
export async function lastToast(page: Page) {
  const toast = page.locator('.toast').last()
  await expect(toast).toBeVisible()
  return toast
}

// The open dialog window
export const dialog = (page: Page) => page.locator('dialog[open]')
