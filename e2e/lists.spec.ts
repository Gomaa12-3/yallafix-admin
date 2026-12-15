import { test, expect, dialog, lastToast } from './fixtures.ts'

test('customers load 20 at a time', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/customers')
  await page.getByRole('tab', { name: /Active/ }).click()
  const rows = page.locator('.data-table tbody tr') // a table on big screens
  await expect(rows).toHaveCount(20)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(rows).toHaveCount(31)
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

test('providers table sorts on the server when a heading is clicked', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/providers')
  const firstName = page.locator('.data-table tbody tr').first().locator('.row-link')
  await expect(firstName).toHaveText('Karim Adel') // by name, A to Z
  await page.getByRole('button', { name: /Rating/ }).click()
  await expect(page.locator('th', { hasText: 'Rating' })).toHaveAttribute('aria-sort', 'descending')
  await expect(firstName).toHaveText('Salma Tarek') // 4.9, highest first
  await page.getByRole('button', { name: /Rating/ }).click()
  await expect(firstName).toHaveText('Omar Fawzy') // 4.2, lowest first
  await firstName.click()
  await expect(page).toHaveURL(/providers\/prv-15/)
})

test('menu groups show how many items wait, and list pages open the first item', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  const disputesLink = page.getByRole('navigation').getByRole('link', { name: /Disputes/ })
  await expect(disputesLink).toContainText('2')
  await disputesLink.click()
  await expect(page).toHaveURL(/disputes\?tab=noShow&id=apl-3/)
  await page.getByRole('button', { name: 'Keep the charge' }).click()
  await page.locator('dialog[open] .reason-input').fill('Calls and photo show nobody opened')
  await page.locator('dialog[open] .btn-primary').click()
  await expect(disputesLink).toContainText('1') // the number drops right after the decision
})

test('activity log: filter by date range', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/activity')
  await expect(page.locator('.entry').first()).toBeVisible()
  await page.getByLabel('From', { exact: true }).fill('2030-01-01')
  await expect(page.getByText('No activity matches these filters.')).toBeVisible()
  await page.getByLabel('To', { exact: true }).fill('2029-12-01')
  await expect(page.locator('#act-date-error')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(page.locator('.entry').first()).toBeVisible()
})
