import { test, expect, dialog, lastToast } from './fixtures.ts'

test('customers load 20 at a time', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/customers')
  await page.getByRole('tab', { name: /Active/ }).click()
  await expect(page.locator('.list-items li')).toHaveCount(20)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.locator('.list-items li')).toHaveCount(31)
  await expect(page.getByText('That’s everything.')).toBeVisible()
})

test('request filters are kept in the address', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/requests')
  await expect(page.locator('.req').first()).toBeVisible()
  const all = await page.locator('.req').count()
  await page.getByLabel('Provider', { exact: true }).selectOption({ label: 'Mona Khaled' })
  await expect(page).toHaveURL(/provider=prv-12/)
  await expect.poll(() => page.locator('.req').count()).toBeLessThan(all)
  await page.reload()
  await expect(page.getByLabel('Provider', { exact: true })).toHaveValue('prv-12')
  await page.getByLabel('From', { exact: true }).fill('2026-12-10')
  await page.getByLabel('To', { exact: true }).fill('2026-12-01')
  await expect(page.locator('#req-date-error')).toBeVisible()
})

test('an action shows up in the activity log', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/reviews')
  await page.getByRole('tab', { name: /Flagged/ }).click()
  await page.locator('li.review').first().getByRole('button', { name: 'Remove' }).click()
  await dialog(page).locator('.reason-input').fill('Insults and a phone number')
  await dialog(page).locator('.btn-danger, .btn-primary').last().click()
  await expect(await lastToast(page)).toBeVisible()

  await page.getByRole('navigation').getByText('Activity log').click()
  const newest = page.locator('.entry').first()
  await expect(newest).toContainText('Removed review')
  await expect(newest).toContainText('Insults and a phone number')
})

test('analytics: custom dates are checked before loading', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/analytics')
  await expect(page.locator('table.slow tbody tr').first()).toBeVisible()
  await page.getByLabel('Period').selectOption('custom')
  await page.locator('#an-from').fill('2025-01-01')
  await expect(page.locator('#an-range-error')).toContainText('366')
  await page.locator('#an-from').fill('2026-10-01')
  await page.locator('#an-to').fill('2026-10-31')
  await expect(page.locator('#an-range-error')).toHaveCount(0)
  await expect(page.locator('canvas').first()).toBeVisible()
})
