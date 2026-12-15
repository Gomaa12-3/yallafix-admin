import { test, expect, dialog, lastToast } from './fixtures.ts'

test('customer not here: removing the charge needs a reason and clears the warning (OI-21)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: /Disputes/ }).click()
  await expect(page).toHaveURL(/disputes\?tab=noShow/)
  await page.getByRole('button', { name: /Customer not here · #1028/ }).click()
  await expect(page.getByText('What happened at the door')).toBeVisible()
  await expect(page.getByText('120 m from the address (limit 300 m)')).toBeVisible()

  await page.getByRole('button', { name: 'Remove charge and warning' }).click()
  await dialog(page).locator('.btn-primary').click()
  await expect(dialog(page).locator('.field-error')).toBeVisible()
  await dialog(page).locator('.reason-input').fill('The WhatsApp message arrived after he left')
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toContainText('Charge and warning removed for Sherif Kamal')

  await page.getByRole('tab', { name: 'Closed' }).click()
  await page.getByRole('button', { name: /#1028/ }).click()
  await expect(page.getByText('The charge and the warning were removed.')).toBeVisible()

  // Follow the link inside the app (a new page load would reset the test data)
  await page.getByRole('link', { name: 'Sherif Kamal' }).click()
  await expect(page.getByText('No-show on #1028 overturned')).toBeVisible()
})

test('warranty refusal: the admin orders a repair by a date (OI-16)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/disputes?tab=warranty&id=wty-2')
  await expect(page.getByText('within the warranty')).toBeVisible()
  await page.getByRole('button', { name: 'Provider must repair' }).click()
  await expect(page.getByLabel('Repair by')).toBeVisible()
  await page.getByLabel('Repair by').fill('2020-01-01')
  await dialog(page).locator('.reason-input').fill('The dripping started after the repair')
  await dialog(page).locator('.btn-primary').click()
  await expect(page.locator('#repair-by-error')).toBeVisible()
  const soon = new Date(Date.now() + 3 * 86_400_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  await page.getByLabel('Repair by').fill(`${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}`)
  await dialog(page).locator('.btn-primary').click()
  await expect(await lastToast(page)).toContainText('Omar Fawzy must repair by')

  await page.getByRole('navigation').getByText('Activity log').click()
  await expect(page.locator('.entry').first()).toContainText('Ordered a warranty repair')
})

test('provider didn\'t come: shown on the board, the request and the provider (OI-22)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/requests')
  await page.getByText('Show ended').click()
  const card = page.locator('.req', { hasText: '#1030' })
  await expect(card).toContainText("Provider didn't come")
  await card.click()
  await expect(page.getByRole('heading', { name: "Provider didn't come" })).toBeVisible()
  await expect(page.getByText('Carried over: the customer chooses another provider')).toBeVisible()
  await page.getByRole('link', { name: 'Nour El-Din Hamdy' }).click()
  await expect(page.locator('.tile', { hasText: "Didn't come" })).toContainText('1')
})

test('late payment after cover shows the money split (OI-20)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/unpaid-fees?id=fee-4')
  await expect(page.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('after the case was covered')).toBeVisible()
  const split = page.locator('table.split')
  await expect(split).toContainText('EGP 360')
  await expect(split).toContainText('EGP 200')
  await expect(split).toContainText('EGP 160')
})
