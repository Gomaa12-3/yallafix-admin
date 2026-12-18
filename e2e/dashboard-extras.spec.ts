import { test, expect } from './fixtures.ts'

test('dashboard shows requests about to expire, money this week and people close to suspension', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  const expiring = page.locator('section', { has: page.getByRole('heading', { name: 'About to expire' }) })
  await expect(expiring.getByRole('link')).toHaveCount(2)
  await expect(expiring.getByRole('link').first()).toContainText('#1051')
  await expect(expiring.getByText('Waiting for the customer to pay the deposit')).toBeVisible()
  const money = page.locator('section', { has: page.getByRole('heading', { name: 'Money this week' }) })
  await expect(money.getByText('Platform commission')).toBeVisible()
  const limit = page.locator('section', { has: page.getByRole('heading', { name: 'Close to suspension' }) })
  await expect(limit.getByRole('link', { name: /Omar Fawzy/ })).toContainText('2 of 3 warnings')
  await limit.getByRole('link', { name: /Rana Wagdy/ }).click()
  await expect(page.getByRole('heading', { name: 'Rana Wagdy' })).toBeVisible()
})

test('the requests chart switches between 7 days, month and year', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  const chart = page.locator('section', { has: page.locator('#trend-title') })
  await expect(chart.locator('#trend-title')).toHaveText('Requests, last 7 days')
  await expect(chart.locator('table tr')).toHaveCount(7)
  await chart.getByRole('radio', { name: 'Month' }).check({ force: true })
  await expect(chart.locator('#trend-title')).toHaveText('Requests, last 30 days')
  await expect(chart.locator('table tr')).toHaveCount(30)
  await chart.getByRole('radio', { name: 'Year' }).check({ force: true })
  await expect(chart.locator('#trend-title')).toHaveText('Requests, last 12 months')
  await expect(chart.locator('table tr')).toHaveCount(12)
  await expect(chart.getByText('This month', { exact: true })).toBeVisible()
})
