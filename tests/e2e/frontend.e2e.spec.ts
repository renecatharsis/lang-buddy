import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  test('asks a new device for the Learner email', async ({ page }) => {
    await page.context().clearCookies()
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle(/Lang Buddy/)
    await expect(page.getByPlaceholder('du@example.com')).toBeVisible()
  })
})
