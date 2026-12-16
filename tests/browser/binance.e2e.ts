import { test, expect } from '@playwright/test'

test('Binance mode connects only the selected candle stream and a combined watchlist', async ({
  page,
}) => {
  const now = Math.floor(Date.now() / 3600000) * 3600000
  const active = new Set<string>()
  let loads = 0
  await page.route('https://data-api.binance.vision/**', (route) => {
    loads++
    const url = new URL(route.request().url())
    expect(url.searchParams.get('interval')).toBe('1h')
    expect(url.searchParams.get('symbol')).toMatch(/^(BTC|ETH)USDT$/)
    return route.fulfill({
      json: [now - 3600000, now].map((t) => [t, '50', '56', '44', '51', '1', t + 3599999]),
      headers: { 'access-control-allow-origin': '*' },
    })
  })
  await page.routeWebSocket('wss://data-stream.binance.vision/**', (ws) => {
    const path = new URL(ws.url()).pathname
    active.add(path)
    ws.onClose(() => active.delete(path))
    if (path === '/stream') {
      ws.send(
        JSON.stringify({
          stream: 'btcusdt@miniTicker',
          data: { e: '24hrMiniTicker', E: Date.now(), s: 'BTCUSDT', o: '50', l: '45', h: '56', c: '55' },
        }),
      )
      return
    }
    const s = path.slice(4).split('@')[0]!.toUpperCase()
    const timer = setInterval(
      () =>
        ws.send(
          JSON.stringify({
            e: 'kline',
            E: Date.now(),
            s,
            k: {
              s,
              i: '1h',
              t: now,
              T: now + 3599999,
              o: '50',
              l: '45',
              h: '56',
              c: '55',
              v: '1',
              x: false,
            },
          }),
        ),
      200,
    )
    ws.onClose(() => {
      clearInterval(timer)
      active.delete(path)
    })
  })
  await page.goto('http://127.0.0.1:5177')
  await expect(page.locator('.feed-info')).toContainText('Binance Spot · BTC/USDT · Live · Forming')
  await expect(page.locator('.ohlc')).toContainText('55.00')
  await expect(page.locator('.study-values')).toContainText('1 BTC traded')
  await expect(page.getByRole('button', { name: 'BTC/USDT', exact: true })).toContainText('+10.00%')
  await page.getByRole('button', { name: 'ETH/USDT' }).click()
  await expect(page.locator('.feed-info')).toContainText('ETH/USDT · Live')
  await expect.poll(() => [...active].sort()).toEqual(['/stream', '/ws/ethusdt@kline_1h'])
  await page.getByRole('button', { name: 'XAU/USD' }).click()
  await expect(page.getByText(/Market data unavailable/)).toBeVisible()
  await expect.poll(() => [...active]).toEqual(['/stream'])
  expect(loads).toBe(2)
})
