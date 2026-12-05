import { expect, test } from '@playwright/test'

test('unknown route shows a not-found page and a link back', async ({
  page,
}) => {
  await page.goto('/ruta-inventada')

  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()

  await expect(
    page.getByRole('link', { name: 'Back to tasks' }),
  ).toHaveAttribute('href', '/')
})
