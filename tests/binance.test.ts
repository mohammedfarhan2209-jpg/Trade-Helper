import { expect, it, vi, afterEach } from 'vitest'
import { binanceSpot, miniTicker } from '../packages/market-data/binance'
import { startFeed, type State } from '../packages/market-data'

afterEach(() => {
  vi.unstubAllGlobals()
})
it('keeps monthly and minute Spot candles distinct and rejects broken boundaries', async () => {
  const response = vi.fn(async (url: string) => {
    expect(url).toContain('symbol=BTCUSDT')
    return Response.json([[1704067200000, '1', '2', '1', '2', '0', 1706745599999]])
  })
  vi.stubGlobal('fetch', response)
  const signal = new AbortController().signal
  expect(await binanceSpot('BTC', '1M').history(signal)).toMatchObject([
    { time: 1704067200, volume: 0, closed: false },
  ])
  await expect(binanceSpot('BTC', '1m').history(signal)).rejects.toThrow('boundary')
  expect(response.mock.calls[0]?.[0]).toContain('interval=1M')
  expect(response.mock.calls[1]?.[0]).toContain('interval=1m')
})

it.runIf(process.env.BINANCE_PROBE === '1')(
  'receives real BTC candles and refreshes after resuming',
  async () => {
    const states: State[] = []
    const session = startFeed(binanceSpot('BTC', '1m'), (state) => states.push(state))
    try {
      for (let i = 0; i < 2; i++) {
        const start = states.length
        await vi.waitFor(() => expect(states.at(-1)?.status).toBe('Live'), { timeout: 18000 })
        expect(states.slice(start).some((s) => s.status === 'Historical' && s.bars.length === 1000)).toBe(
          true,
        )
        session.pause()
        if (i === 0) session.resume()
      }
    } finally {
      session.stop()
    }
  },
  40000,
)

it('rejects stale, mismatched and corrupt watchlist updates', () => {
  const now = Date.now()
  const parse = (fields: object) =>
    miniTicker(
      JSON.stringify({
        stream: 'btcusdt@miniTicker',
        data: {
          e: '24hrMiniTicker',
          s: 'BTCUSDT',
          E: now,
          o: '10',
          c: '11',
          l: '8',
          h: '12',
          ...fields,
        },
      }),
      new Set(['BTC']),
      now,
    )
  expect(parse({})?.quote.day.close).toBe(11)
  expect(parse({ s: 'ETHUSDT' })).toBeUndefined()
  expect(parse({ E: now - 20000 })).toBeUndefined()
  expect(() => parse({ h: '9' })).toThrow()
  expect(() => parse({ o: '' })).toThrow()
})
