import { expect, test, type Page } from '@playwright/test'

import { installApi } from './support'

const banner = {
  id: 'promo', title: 'New Year sale', subtitle: null, imageUrl: null, ctaText: null, ctaUrl: null,
  placement: 'homepage-hero', priority: 1, bannerType: 'PROMOTIONAL', badgeText: null, offers: [],
}
const featured = {
  ...banner, id: 'featured', title: 'Weekend dining', bannerType: 'FEATURED_OFFERS',
  offers: [
    { id: 'o1', unique_id: 'o1', title: 'Up to 30% off at Rice House', bank: 'hnb', merchant_name: 'Rice House', discount_percentage: '30', discount_qualifier: 'UP_TO', valid_to: null, image_url: null },
    { id: 'o2', unique_id: 'o2', title: '15% off at Tea Room', bank: 'boc', merchant_name: 'Tea Room', discount_percentage: '15', discount_qualifier: 'EXACT', valid_to: null, image_url: null },
  ],
}
const question = (id: string, options: string[]) => ({
  id, type: 'single', required: true, prompt: `Question ${id}`, options: options.map((label) => ({ id: label, label })),
})

const stub = (page: Page, path: string, body: unknown) =>
  page.route((url) => url.pathname === path, (route) => route.fulfill({ json: body }))

test('the banner lists its slides and shows the bank’s own discount wording', async ({ page }) => {
  await installApi(page)
  await page.route((url) => url.pathname === '/api/banners/active', (route) =>
    route.fulfill({ json: { items: route.request().url().includes('homepage-hero') ? [banner, featured] : [], total: 2 } })
  )
  await page.goto('/')
  const hero = page.locator('section[aria-roledescription="carousel"]')
  await expect(hero.getByRole('heading', { name: 'New Year sale' })).toBeVisible()

  await hero.getByRole('tab', { name: /Rice House/ }).click()
  await expect(hero.getByText('Up to 30% off', { exact: true })).toBeVisible()
  await expect(hero.getByRole('link', { name: 'View offer' })).toHaveAttribute('href', '/offers/o1')

  await page.keyboard.press('ArrowRight')
  await expect(hero.getByText('15% off', { exact: true })).toBeVisible()
})

test('alerts show on the bell, are grouped by age, and a removal can be undone', async ({ page }) => {
  await installApi(page)
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
  await stub(page, '/api/notifications', {
    items: [
      { id: 'n1', title: 'Fresh alert', body: 'Now', imageUrl: null, deepLink: '/offers/o1', sentAt: at(0) },
      { id: 'n2', title: 'Old alert', body: 'Then', imageUrl: null, deepLink: null, sentAt: at(20) },
      { id: 'n3', title: 'Stale campaign', body: 'Long ago', imageUrl: null, deepLink: null, sentAt: at(45) },
    ],
    total: 2,
  })
  await page.goto('/')
  await page.getByRole('button', { name: '2 unread notifications' }).click()

  const panel = page.getByRole('dialog', { name: 'Deal alerts' })
  await expect(panel.getByRole('region', { name: 'Today' })).toContainText('Fresh alert')
  await expect(panel.getByRole('region', { name: 'Older' })).toContainText('Old alert')

  await panel.getByRole('button', { name: 'Clear all' }).click()
  await expect(panel.getByText('No alerts yet')).toBeVisible()
  await panel.getByRole('button', { name: 'Undo' }).click()
  await expect(panel.getByRole('listitem')).toHaveCount(2)

  await panel.getByRole('button', { name: 'Old alert' }).click()
  await expect(panel.getByText('1 new')).toBeVisible()
})

test('the vote asks one question at a time and sends every answer once', async ({ page }) => {
  await page.clock.install()
  await installApi(page)
  await stub(page, '/api/submit-offer-prompt', {
    show: true, title: 'Help us improve', body: 'Two questions', ctaText: 'Vote now', ctaUrl: '', cooldownDays: 7, mode: 'feedback',
    questions: [question('one', ['Yes', 'No']), question('two', ['Shops', 'Events'])],
  })
  const sent: unknown[] = []
  await page.route((url) => url.pathname === '/api/feedback', (route) => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: { ok: true } })
  })
  const loaded = page.waitForResponse('**/api/submit-offer-prompt')
  await page.goto('/')
  await (await loaded).finished()
  const card = page.getByRole('dialog', { name: 'Help us improve' })
  await expect(async () => {
    await page.clock.runFor(2000)
    await expect(card).toBeVisible({ timeout: 300 })
  }).toPass()

  await card.getByRole('button', { name: 'Vote now' }).click()
  await card.getByRole('button', { name: 'Yes' }).click()
  await page.clock.runFor(500)
  await expect(card.getByText('Question 2 of 2')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Send answers' })).toBeDisabled()
  await card.getByRole('button', { name: 'Events' }).click()
  await card.getByRole('button', { name: 'Send answers' }).click()
  await expect(card.getByText('Thanks for your feedback!')).toBeVisible()
  expect(sent).toEqual([{ answers: { one: 'Yes', two: 'Events' }, source: 'web', locale: 'en' }])
})

test('a homepage effect stays on the homepage; a sitewide one follows the visitor', async ({ page }) => {
  await installApi(page)
  let scope = 'homepage'
  await page.route((url) => url.pathname === '/api/site-effects', (route) =>
    route.fulfill({ json: { show: true, effectType: 'lanterns', intensity: 'low', scope, label: null } })
  )
  const canvas = page.locator('canvas[data-effect="lanterns"]')
  await page.goto('/')
  await expect(canvas).toBeVisible()
  await page.goto('/merchants')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(canvas).toHaveCount(0)
  scope = 'sitewide'
  await page.reload()
  await expect(canvas).toBeVisible()
})
