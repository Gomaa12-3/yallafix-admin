import { test, expect, dialog, lastToast } from './fixtures.ts'

const depositWindow = (page: import('@playwright/test').Page) => page.locator('.rule', { hasText: 'Deposit payment window' })

test('saving a rule needs a reason and adds a version to its history (UC-A22)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/rules')
  await depositWindow(page).getByText('History').click()
  await expect(dialog(page).locator('.versions li').first()).toBeVisible()
  const before = await dialog(page).locator('.versions li').count()
  await page.keyboard.press('Escape')

  await page.locator('[id="PRM-02.value"]').fill('45')
  await page.getByText('Review and save').click()
  await dialog(page).locator('.reason-input').fill('Customers asked for more time')
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toContainText('Rules saved')

  await depositWindow(page).getByText('History').click()
  await expect(dialog(page).locator('.versions li')).toHaveCount(before + 1)
})

test('leaving with unsaved changes asks first', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/rules')
  await page.locator('[id="PRM-02.value"]').fill('40')
  await page.getByRole('navigation').getByText('Reviews').click()
  await expect(page.getByRole('dialog', { name: 'Leave without saving?' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(page).toHaveURL(/\/rules/)
  await page.getByRole('navigation').getByText('Reviews').click()
  await dialog(page).locator('.btn-danger').click()
  await expect(page).toHaveURL(/\/reviews/)
})
