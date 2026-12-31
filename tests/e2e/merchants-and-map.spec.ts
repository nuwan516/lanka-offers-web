import { expect, test } from './support'

test.describe('Merchants directory', () => {
  test('shows shops by group and opens one', async ({ page }) => {
    await page.goto('/merchants')

    await expect(page.getByRole('heading', { level: 2, name: 'Most offers' })).toBeVisible()
    const groups = page.getByRole('navigation', { name: 'Category' })
    await groups.getByRole('button', { name: /Food & dining/ }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Most offers' })).toHaveCount(0)
    await page.getByRole('main').getByRole('link', { name: /Pizza Hut/ }).click()
    await expect(page).toHaveURL(/\/merchants\/.+/)
  })

  test('a search without a match can be cleared', async ({ page }) => {
    await page.goto('/merchants')
    await page.getByRole('main').getByRole('searchbox').or(page.getByRole('main').getByPlaceholder('Search merchants')).first().fill('zzzz')
    await expect(page.getByText('No merchants found')).toBeVisible()
    await page.getByRole('button', { name: 'Clear' }).last().click()
    await expect(page.getByRole('heading', { level: 2, name: 'Most offers' })).toBeVisible()
  })
})

test.describe('Nearby map pins', () => {
  test('pressing a pin marks the list row and shows the offer on the map', async ({ page }) => {
    await page.goto('/nearby')
    await page.locator('.offer-pin').click()

    await expect(page.getByRole('article').filter({ hasText: 'Keells Fort' })).toHaveAttribute('data-selected', 'true')
    const card = page.getByRole('button', { name: 'Close' })
    await expect(card).toBeVisible()
    await card.click()
    await expect(page.locator('article[data-selected]')).toHaveCount(0)
  })

  test('phones switch between the list and a full map @mobile', async ({ page }) => {
    await page.goto('/nearby')
    await expect(page.locator('.leaflet-container')).toBeHidden()

    await page.getByRole('button', { name: 'View map' }).click()
    await expect(page.locator('.offer-pin')).toBeInViewport()

    await page.getByRole('button', { name: 'View list' }).click()
    await expect(page.getByRole('article').first()).toBeVisible()
  })
})
