import { test, expect, lastToast } from './fixtures.ts'

// Admin parts of the class diagram, ERD and activity diagrams (AD-09, AD-10, UC-S06, UC-S07)

test('a stopped job shows stop photos and takes a partial payment (UC-A18 A4)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/requests/r-1032')
  await expect(page.getByText('Ended because:')).toBeVisible()
  await expect(page.getByText('Provider stopped the job', { exact: true })).toBeVisible()
  await expect(page.locator('.group-label', { hasText: 'Stop photos' })).toBeVisible()
  const amount = page.getByLabel('Pay the provider for the partial work (EGP)')
  await expect(amount).toHaveValue('0')
  await page.getByRole('radio', { name: /Discrepancy found/ }).check()
  await page.getByLabel('Note').fill('Tap fitted but left loose')
  await amount.fill('900')
  await page.getByRole('button', { name: 'Save proof of work' }).click()
  await expect(page.locator('#partial-pay-error')).toContainText('more than allowed')
  await amount.fill('200')
  await page.getByRole('button', { name: 'Save proof of work' }).click()
  await expect(await lastToast(page)).toContainText('Proof of work saved')
  await expect(page.getByText('Paid to the provider for the partial work:')).toBeVisible()
})

test('provider page lists warnings with points, payouts and days off', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/providers/prv-7')
  await expect(page.getByText('3 of 3 points')).toBeVisible()
  await expect(page.getByText('Stopped a job during the work')).toBeVisible()
  await expect(page.getByText('+2 points')).toBeVisible()
  await expect(page.getByRole('link', { name: 'See failed payouts' })).toBeVisible()
  await page.goto('/providers/prv-21')
  await expect(page.getByText('Day off', { exact: true })).toBeVisible()
  await expect(page.getByText('Start-date cancellation charge')).toBeVisible()
})

test('failed payouts: retry waits for the new account; a refund can be retried', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: /Failed payouts/ }).click()
  await expect(page.getByRole('heading', { name: 'Failed payouts and refunds' })).toBeVisible()
  const hossam = page.locator('li.item', { hasText: 'Hossam Nabil' })
  await expect(hossam.getByRole('button', { name: 'Try again' })).toBeDisabled()
  await expect(hossam.getByText('You can try again after they do')).toBeVisible()
  await page.locator('li.item', { hasText: 'Nour El-Din Hamdy' }).getByRole('button', { name: 'Try again' }).click()
  await expect(await lastToast(page)).toContainText('Payout sent again')
  await page.locator('li.item', { hasText: 'Nada Ibrahim' }).getByRole('button', { name: 'Try again' }).click()
  await expect(await lastToast(page)).toContainText('Refund sent again')
  await page.getByRole('tab', { name: 'Retried' }).click()
  await expect(page.locator('li.item')).toHaveCount(2)
})

test('categories can be put in order', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/categories')
  const names = page.locator('.cat h2')
  await expect(names.first()).toHaveText('Plumbing')
  await expect(page.getByRole('button', { name: 'Move Plumbing earlier' })).toBeDisabled()
  await page.getByRole('button', { name: 'Move Plumbing later' }).click()
  await expect(names.nth(0)).toHaveText('Electrical')
  await expect(names.nth(1)).toHaveText('Plumbing')
  await expect(page.getByRole('status').filter({ hasText: 'Plumbing is now number 2' })).toBeAttached()
})
