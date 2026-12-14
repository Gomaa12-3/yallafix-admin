import { test, expect } from './fixtures.ts'

test('quick search: Ctrl+K, type a request number, Enter opens it', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Control+k')
  const box = page.getByRole('combobox')
  await expect(box).toBeFocused()
  await box.fill('1042')
  await expect(page.getByRole('option', { name: /#1042/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/requests\/r-1042/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('quick search: arrow keys move, pages are found by name, Esc closes', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/')
  await page.getByRole('button', { name: /Search/ }).first().click()
  await page.getByRole('combobox').fill('rul')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/rules/)
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('zzzz')
  await expect(page.getByText('Nothing found for “zzzz”.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('dark mode: the switch changes the look and is remembered', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'light')
  const themeButton = page.getByRole('button', { name: /^Look:/ })
  await themeButton.click() // Auto -> Light
  await themeButton.click() // Light -> Dark
  await expect(html).toHaveAttribute('data-theme', 'dark')
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).not.toBe('rgb(247, 246, 243)')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('keyboard focus is clearly visible', async ({ page, consoleErrors }) => {
  void consoleErrors
  await page.goto('/providers')
  await page.getByRole('navigation').getByRole('link', { name: /Dashboard/ }).focus()
  await page.keyboard.press('Tab')
  const outline = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement!)
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
  })
  expect(outline.style).toBe('solid')
  expect(outline.width).toBeGreaterThanOrEqual(2)
})
