import { test, expect } from './fixtures.ts'

test.describe('logging in', () => {
  test.use({ loggedIn: false })

  test('an admin logs in and lands on the dashboard', async ({ page, consoleErrors }) => {
    void consoleErrors
    await page.goto('/')
    await expect(page).toHaveURL(/\/login/)
    await page.getByLabel('Email').fill('admin@yallafix.test')
    await page.getByLabel('Password', { exact: true }).fill('Password123!')
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL('http://localhost:5175/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('a customer account is refused', async ({ page, consoleErrors }) => {
    void consoleErrors
    await page.goto('/login')
    await page.getByLabel('Email').fill('customer@yallafix.test')
    await page.getByLabel('Password', { exact: true }).fill('Password123!')
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page.getByRole('alert')).toContainText(/admin/i)
  })
})

test('log out from the sidebar', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login/)
})

test('inactivity: warning for the last minute, then logged out (PRM-11)', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.clock.install()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.clock.fastForward('29:10')
  await page.clock.runFor(2_000)
  await expect(page.getByRole('dialog', { name: 'Are you still there?' })).toBeVisible()
  await page.getByRole('button', { name: 'Stay logged in' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.clock.fastForward('30:30')
  await page.clock.runFor(3_000)
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByText('You were logged out after a period without activity')).toBeVisible()
})

test('admin rights removed while logged in: logged out with a message', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/providers')
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('yf:not-admin')))
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByText('Your admin access was removed')).toBeVisible()
})
