import { test, expect } from '@playwright/test'

test('local markets separate stale and fresh metals from Kraken candles and recover a lost stream', async ({
  page,
}) => {
  await page.route('https://data-api.binance.vision/**', (r) => r.fulfill({ status: 403 }))
  await page.routeWebSocket('wss://data-stream.binance.vision/**', (ws) => ws.close())
  await page.route('https://api.gold-api.com/price/*', (r) => {
    const symbol = r.request().url().split('/').pop()
    return r.fulfill({
      json: {
        symbol,
        price: symbol === 'XAU' ? 2100 : 32,
        currency: 'USD',
        updatedAt: new Date(Date.now() - (symbol === 'XAG' ? 120000 : 0)).toISOString(),
      },
    })
  })
  let requests = 0
  const time = Math.floor(Date.now() / 3600000) * 3600
  await page.route('https://api.kraken.com/**', (r) => {
    requests++
    const pair = new URL(r.request().url()).searchParams.get('pair')!.slice(0, 3)
    return r.fulfill({
      json: {
        error: [],
        result: {
          ['Z' + pair + 'ZUSD']: [time - 3600, time].map((t) => [
            t,
            '1.12',
            '1.23',
            '1.01',
            '1.13',
            '1.12',
            '2',
            2,
          ]),
        },
      },
    })
  })
  let lose = () => {}
  await page.routeWebSocket('wss://ws.kraken.com/**', (ws) => {
    ws.onMessage((raw) => {
      const { params } = JSON.parse(String(raw))
      if (params.channel !== 'ohlc') return
      lose = () => ws.close()
      const timer = setInterval(
        () =>
          ws.send(
            JSON.stringify({
              channel: 'ohlc',
              type: 'update',
              timestamp: new Date().toISOString(),
              data: [
                {
                  symbol: params.symbol[0],
                  interval: 60,
                  interval_begin: new Date(time * 1000).toISOString(),
                  open: 1.12,
                  high: 1.23,
                  low: 1.01,
                  close: 1.14,
                  volume: 3,
                },
              ],
            }),
          ),
        200,
      )
      ws.onClose(() => clearInterval(timer))
    })
  })
  await page.goto('http://127.0.0.1:5178')
  const pick = (asset: string) => page.getByRole('button', { name: asset + '/USD', exact: true }).click()
  const info = page.locator('.feed-info')
  await pick('XAU')
  await expect(info).toContainText('Gold API · XAU/USD · Spot')
  await expect(page.locator('.price')).toContainText('2,100.00')
  await expect(page.locator('canvas')).toHaveCount(0)
  await pick('XAG')
  await expect(info).toContainText('XAG/USD · Stale')
  await expect(page.locator('.metal-panel')).toContainText('Last known price')
  await pick('EUR')
  await expect(info).toContainText('Kraken Spot · EUR/USD · Live')
  await expect(page.locator('.ohlc')).toContainText('1.14000')
  lose()
  await expect(info).toContainText('Disconnected')
  await expect(info).toContainText('Live')
  expect(requests).toBe(2)
  await pick('GBP')
  await expect(info).toContainText('GBP/USD · Live')
  await pick('XAU')
  await expect(page.locator('.ohlc')).toHaveCount(0)
})
