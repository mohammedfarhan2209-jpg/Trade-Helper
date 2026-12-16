import { expect, test } from '@playwright/test'
test('saved instruments, filters, opening interval, appearance, news and calendar persist across a reload', async ({
  page,
}) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const dialog = page.locator('.sheet')
  await page.route('https://**/*', (r) => r.abort())
  let calls = 0
  await page.route('**/api/news', (r) => {
    calls++
    return r.fulfill({
      json: {
        stories: [
          {
            url: 'https://www.bls.gov/test',
            source: 'BLS',
            title: 'Economic indicators',
            time: Date.now() - 5000,
          },
        ],
        checked: Date.now(),
        missing: ['ECB'],
      },
    })
  })
  await page.goto('http://127.0.0.1:4176')
  await click('Add to watchlist')
  await click('Watchlist')
  await page.getByLabel('Search markets').fill('Ethereum')
  await dialog.locator('.addMarket').click()
  await click('Move ETH/USDT up')
  await expect(dialog.locator('.openSaved').first()).toContainText('ETH/USDT')
  await click('Prices & changes')
  await expect(dialog.locator('script')).toHaveCount(1)
  await click('My list · 2')
  await dialog.locator('.openSaved').first().click()
  await click('Settings')
  await page.getByLabel('Appearance').selectOption('light')
  await page.getByLabel('Calendar and news time zone').selectOption('UTC')
  await page.getByLabel('Chart opening interval').selectOption('4h')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('h1')).toContainText('ETH/USDT')
  expect(await page.locator('.host script').textContent()).toContain('"interval":"240"')
  await page.setViewportSize({ width: 360, height: 780 })
  await click('Calendar')
  await expect(page.getByLabel('Time zone', { exact: true })).toHaveValue('UTC')
  await click('Close calendar')
  await click('Watchlist')
  await expect(dialog.locator('.openSaved').first()).toContainText('ETH/USDT')
  await click('Remove ETH/USDT')
  await expect(dialog.locator('.openSaved')).toHaveCount(1)
  await click('Close panel')
  await click('News')
  await click('Breaking')
  await expect(dialog.locator('.story')).toContainText('Economic indicators')
  await expect(dialog).toContainText('Unavailable sources')
  await click('Close panel')
  await click('News')
  await click('Official')
  await expect(dialog.locator('.story')).toHaveCount(1)
  expect(calls).toBe(1)
  expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true)
})
