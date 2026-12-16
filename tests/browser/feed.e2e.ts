import { test, expect } from '@playwright/test'

// Intercept only the dev server's adapter registry. No fixture code enters either static build.
test('updates the existing chart without resetting zoom and releases the previous subscription', async ({
  page,
}) => {
  await page.route('**/src/providers.ts*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
    export const localMarkets=false, localSpot=false, showSamples=false
    export function feedFor(market,frame){
      if(market.group!=='Crypto')return
      const pair=market.base+'/'+market.quote
      const start=Math.floor(Date.now()/3600000)*3600
      const rows=Array.from({length:240},(_,i)=>({
        time:start-(239-i)*3600,open:50,high:55,low:45,close:50,closed:i!==239
      }))
      return {pair,source:'Test fixture',nextOpen:t=>t+3600,history:async()=>rows,
        subscribe(signal,receive){
          const root=document.documentElement
          root.dataset.active=String(Number(root.dataset.active||0)+1)
          signal.addEventListener('abort',()=>root.dataset.active=String(Number(root.dataset.active)-1))
          window.addEventListener('test-tick',()=>receive({candle:{...rows.at(-1),close:54},observedAt:Date.now()}),{signal})
        }}
    }
  `,
    }),
  )
  await page.goto('/')
  await expect(page.locator('.feed-info')).toContainText('BTC/USDT · Historical')
  await page.getByTitle('Zoom in').click()
  const axis = page.locator('.canvas tr').last().locator('canvas').first()
  await expect(axis).toBeVisible()
  const before = await axis.screenshot()
  await page.evaluate(() => window.dispatchEvent(new Event('test-tick')))
  await expect(page.locator('.feed-info')).toContainText('BTC/USDT · Live')
  await expect(page.locator('.ohlc')).toContainText('54.00')
  await expect(page.locator('.study-values')).toContainText('50.80')
  expect((await axis.screenshot()).equals(before)).toBe(true)
  await page.getByRole('button', { name: 'ETH/USDT' }).click()
  await expect(page.locator('.feed-info')).toContainText('ETH/USDT · Historical')
  await expect(page.locator('html')).toHaveAttribute('data-active', '1')
  await page.getByRole('button', { name: 'XAU/USD' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-active', '0')
  await expect(page.getByText(/Market data unavailable/)).toBeVisible()
})
