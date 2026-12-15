import { test, expect } from '@playwright/test'
import { frames } from '../../apps/web/src/markets'

test('desktop chart controls, crosshair and watchlist', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByText('Simulated data', { exact: true })).toBeVisible()
  const ohlc = page.locator('.ohlc')
  await expect(ohlc).toBeVisible()
  for (const f of frames) {
    const control = page.getByRole('button', { name: f, exact: true })
    await control.click()
    await expect(control).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.canvas canvas').first()).toBeAttached()
  }
  await page.getByText('1h', { exact: true }).click()
  const original = await ohlc.textContent()
  await page.locator('.plot').hover({ position: { x: 220, y: 190 } })
  await expect(ohlc).not.toHaveText(original!)
  for (const title of [
    'Zoom in',
    'Zoom out',
    'Reset view',
    'Line chart',
    'Candlesticks',
    'Toggle grid',
    'Full screen',
    'Exit full screen',
  ]) {
    await page.getByTitle(title, { exact: true }).click()
  }
  await page.getByRole('button', { name: 'ETH/USDT' }).click()
  await expect(page.locator('.instrument')).toContainText('Ethereum')
  await page.getByTitle('Remove from watchlist').click()
  await expect(page.locator('.row')).toHaveCount(9)
  await page.getByTitle('Add to watchlist').click()
  await page.getByTitle('Toggle watchlist').click()
  await expect(page.locator('aside')).toBeHidden()
  await page.keyboard.press('/')
  await page.getByRole('textbox').fill('no such market')
  await expect(page.getByText('No instruments found')).toBeVisible()
  await page.getByRole('textbox').fill('xauusd')
  await page.keyboard.press('Enter')
  await expect(page.locator('.instrument')).toContainText('Gold')
  expect(errors).toEqual([])
})

test('phone watchlist, search and chart navigation', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('/')
  await page.getByText('Watchlist', { exact: true }).last().tap()
  await page.getByTitle('Edit watchlist').tap()
  await page.getByRole('textbox').fill('Cardano')
  await page.locator('.results button').tap()
  await page.getByTitle('Close search').tap()
  await page.getByRole('button', { name: 'ADA/USDT' }).tap()
  await expect(page.locator('.instrument')).toContainText('Cardano')
  await page.getByTitle('Zoom in').tap()
  await page.locator('nav').getByText('Search').tap()
  await page.getByText('Forex', { exact: true }).last().tap()
  await page.locator('.results button').first().tap()
  await expect(page.locator('.instrument')).toContainText('EUR/USD')
  await page.close()
})

test('no horizontal page overflow', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.ohlc')).toBeVisible()
  for (const width of [320, 390, 620, 621, 768, 901, 1024, 1440]) {
    await page.setViewportSize({ width, height: 740 })
    await page.waitForTimeout(120)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width)
    const bounds = await page.getByTitle('Full screen').boundingBox()
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(
      (await page.locator('article').boundingBox())!.width,
    )
  }
})
test('production has no simulated quotes or candles', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174')
  await expect(page.getByText(/Market data unavailable/)).toBeVisible()
  await expect(page.locator('.price, .ohlc, .spark, canvas')).toHaveCount(0)
  await expect(page.locator('.badge')).toHaveText('No feed')
})

test('standalone preview identifies simulated prices in all views', async ({ page }) => {
  const outside: string[] = []
  page.on('request', req => {
    if (new URL(req.url()).origin !== 'http://127.0.0.1:4175') outside.push(req.url())
  })
  await page.goto('http://127.0.0.1:4175')
  await expect(page.getByRole('note')).toContainText('All prices are simulated')
  await expect(page.locator('.ohlc')).toBeVisible()
  await page.getByTitle('Full screen', { exact: true }).click()
  await expect(page.getByRole('note')).toBeVisible()
  await expect(page.locator('.quote .badge')).toHaveText('Simulated data')
  await page.getByTitle('Exit full screen').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.locator('nav').getByText('Watchlist').click()
  await expect(page.getByRole('note')).toBeVisible()
  await page.getByRole('button', { name: 'ETH/USDT' }).click()
  await expect(page.locator('.instrument')).toContainText('Ethereum')
  expect(outside).toEqual([])
})
