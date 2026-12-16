import { test, expect } from '@playwright/test'

test('public chart selection, provider failure, stock delays and stale metals', async ({ page }) => {
  const sockets: string[] = []
  page.on('websocket', (ws) => sockets.push(ws.url()))
  await page.route('https://s3.tradingview.com/**', (route) => route.abort())
  await page.route('https://api.gold-api.com/**', (route) =>
    route.fulfill({
      json: { price: 100, updatedAt: '2025-01-02T10:12:00Z', symbol: 'XAU', currency: 'USD' },
    }),
  )
  await page.goto('http://127.0.0.1:4176')
  await expect(page.getByRole('alert')).toContainText('Chart unavailable')
  await expect(page.locator('.list button')).toHaveCount(30)
  await expect(page.getByRole('link')).toHaveAttribute('href', /BINANCE%3ABTCUSDT/)
  await expect(page.locator('.metals')).toContainText('Stale')
  await page.getByText('Forex', { exact: true }).click()
  await expect(page.locator('.list button')).toHaveCount(2)
  await expect(page.getByRole('link')).toHaveAttribute('href', /FX_IDC%3AEURUSD/)
  await page.getByText('US stocks', { exact: true }).click()
  await expect(page.locator('.list button')).toHaveCount(10)
  await expect(page.getByText('Delayed prices')).toBeVisible()
  await page.setViewportSize({ width: 360, height: 800 })
  await page.getByRole('searchbox').fill('Apple')
  await page.locator('.list button').click()
  await expect(page.getByRole('link')).toHaveAttribute('href', /NASDAQ%3AAAPL/)
  await page.getByRole('button', { name: 'Reload chart' }).click()
  await expect(page.locator('.host script')).toHaveCount(1)
  await expect(page.locator('body')).not.toContainText(/Simulated|Real-time feed/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  expect(sockets).toEqual([])
})
