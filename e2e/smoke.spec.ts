import { test, expect } from './fixtures.ts'

// Every page opens without errors, in both languages (and on a phone, see playwright.config.ts)
const pages = ['/', '/applications', '/providers', '/providers/prv-12', '/customers', '/customers/cus-7', '/requests', '/requests/r-1042', '/reports', '/disputes', '/disputes?tab=warranty&id=wty-2', '/requests/r-1030', '/unpaid-fees', '/unpaid-fees?id=fee-4', '/cancellation-charges', '/categories', '/reviews', '/analytics', '/rules', '/activity']

for (const locale of ['en', 'ar'] as const) {
  test.describe(`all pages (${locale})`, () => {
    test.use({ appLocale: locale })
    for (const path of pages) {
      test(`opens ${path}`, async ({ page, consoleErrors }) => {
        void consoleErrors
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        // Loading placeholders are gone (closed windows may hold hidden ones)
        await expect(page.locator('.skeleton:visible')).toHaveCount(0)
        // Nothing wider than the screen (a sideways scroll on phones is a layout bug)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow).toBeLessThanOrEqual(1)
      })
    }
  })
}

test('an unknown address shows the not-found page', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
