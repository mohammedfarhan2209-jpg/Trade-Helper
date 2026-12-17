import { it, expect, vi } from 'vitest'
import { classify, parseFeed, unique, validLink } from '../packages/news'
import { onRequestGet } from '../functions/api/news'
import { moveSymbol, parseSettings } from '../apps/web/src/preferences'

const xml =
  '<item><title>Monetary policy &amp; inflation</title><link><![CDATA[https://www.federalreserve.gov/test]]></link><pubDate><![CDATA[Fri, 11 Dec 2026 16:00:00 GMT]]></pubDate></item>'
it('keeps original dates and sources, deduplicates, rejects deceptive links and future content', () => {
  const time = Date.parse('2026-12-11T16:00:00Z')
  const items = parseFeed(xml + xml, 'Federal Reserve', time)
  expect(unique(items)).toHaveLength(1)
  expect(items[0]).toMatchObject({ title: 'Monetary policy & inflation', time })
  expect(classify(items[0]!).markets).toContain('Gold')
  expect(parseFeed(xml, 'Federal Reserve', time - 1)).toEqual([])
  expect(parseFeed(xml, 'ECB', time)).toEqual([])
  expect(validLink('https://www.bls.gov.evil.invalid', 'BLS')).toBe(false)
  expect(validLink('javascript:alert(1)', 'BLS')).toBe(false)
})
it('serves partial results, only fetches fixed addresses and serves the next request from cache', async () => {
  let cached: Response | undefined
  vi.stubGlobal('caches', {
    default: {
      match: async () => cached,
      put: async (_: Request, response: Response) => {
        cached = response
      },
    },
  })
  const fetcher = vi.fn(async (url: string) =>
    url.includes('federalreserve')
      ? new Response(xml.replace('2026', '2020'))
      : Response.redirect('https://evil.invalid/redirect', 302),
  )
  vi.stubGlobal('fetch', fetcher)
  try {
    const context = {
      request: new Request('https://example.org/api/news?url=https://evil.invalid'),
      waitUntil: () => {},
    }
    const first = await onRequestGet(context)
    const second = await onRequestGet(context)
    expect(await first.json()).toMatchObject({ missing: ['ECB', 'BLS'] })
    expect((await second.json()).stories).toHaveLength(1)
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: 'manual' }))
    expect(fetcher.mock.calls.every(([url]) => !url.includes('evil.invalid'))).toBe(true)
  } finally {
    vi.unstubAllGlobals()
  }
})
it('restores only known markets and supported preferences', () => {
  const prefs = parseSettings({
    active: 'unknown',
    interval: '__proto__',
    zone: 'constructor',
    theme: 'light',
    saved: ['XAU', 'XAU', 'BAD', 'NASDAQ:NVDA'],
  })
  expect(prefs).toEqual({
    active: 'BINANCE:BTCUSDT',
    interval: '1h',
    zone: 'IST',
    theme: 'light',
    saved: ['XAU', 'NASDAQ:NVDA'],
  })
  expect(moveSymbol(prefs.saved, 0, 1)).toEqual(['NASDAQ:NVDA', 'XAU'])
  expect(moveSymbol(prefs.saved, 0, -1)).toEqual(prefs.saved)
})
