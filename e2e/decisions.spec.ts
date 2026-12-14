import { test, expect, dialog, lastToast } from './fixtures.ts'

test('an application cannot be approved before the ID is checked (UC-A03)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/applications?id=app-77')
  const approve = page.locator('.action-bar .btn-primary')
  await expect(approve).toBeDisabled()
  const verify = page.getByRole('button', { name: 'Mark ID as verified' })
  await expect(verify).toBeDisabled()
  for (const box of await page.locator('.id-check .choice input').all()) await box.check()
  await verify.click()
  await expect(await lastToast(page)).toBeVisible()
  await expect(approve).toBeEnabled()
  await approve.click()
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toContainText('approved')
})

test('a report needs a finding before any action, and a reason per action (UC-A19, UC-A23)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/reports?tab=reports&id=rep-29')
  await expect(page.locator('.action-bar')).toHaveCount(0)
  await page.locator('input[value=breach]').check()
  await page.locator('#finding-note').fill('Chat confirms the rude reply')
  await page.getByRole('button', { name: 'Save finding' }).click()
  await expect(await lastToast(page)).toContainText('Finding saved')

  await page.locator('.action-bar').getByText('Take action').click()
  await dialog(page).locator('input[value=warning]').check()
  await dialog(page).locator('.btn-primary').click()
  await expect(dialog(page).locator('.field-error').first()).toBeVisible() // reason missing
  await page.locator('#reason-warning').fill('Rude to the customer, confirmed in chat')
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toContainText('Action taken')
})

test('a cancellation charge must be a whole amount (UC-A27)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/cancellation-charges?id=can-5')
  await page.locator('#charge-amount').fill('12.5')
  await page.locator('#charge-note').fill('Kitchen, bathroom and two rooms done')
  await page.getByText('Review and send').click()
  await expect(page.locator('#charge-amount')).toHaveAttribute('aria-invalid', 'true')
  await page.locator('#charge-amount').fill('650')
  await page.getByText('Review and send').click()
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toBeVisible()
})

test('removing a provider needs the name typed exactly', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/providers/prv-15')
  await page.getByRole('button', { name: 'Remove' }).click()
  await dialog(page).locator('.reason-input').fill('Repeated serious complaints')
  await dialog(page).locator('.type-input').fill('omar')
  await dialog(page).locator('.btn-danger').click()
  await expect(dialog(page)).toBeVisible()
  await dialog(page).locator('.type-input').fill('Omar Fawzy')
  await dialog(page).locator('.btn-danger').click()
  await expect(await lastToast(page)).toBeVisible()
})
