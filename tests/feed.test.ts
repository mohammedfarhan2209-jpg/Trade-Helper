import { afterEach, expect, test, vi } from 'vitest'
import {
  startFeed,
  normalize,
  validBar,
  nextUtcOpen,
  type Feed,
  type State,
  type Tick,
} from '../packages/market-data'

const t = Date.UTC(2024, 1, 1) / 1000
const first = { time: t, open: 5, high: 8, low: 4, close: 6, closed: true }
const forming = { ...first, time: t + 60, closed: false }
const next = (n: number) => nextUtcOpen('1m', n)
afterEach(() => {
  vi.useRealTimers()
})
function fixture(history: Feed['history'] = async () => [first, forming]) {
  vi.useFakeTimers()
  vi.setSystemTime((t + 110) * 1000)
  const states: State[] = []
  const connections: { signal: AbortSignal; receive: (tick: Tick) => void; close: () => void }[] = []
  const feed: Feed = {
    source: 'Test fixture',
    pair: 'TEST/UNIT',
    nextOpen: next,
    history,
    subscribe(signal, receive, close) {
      connections.push({ signal, receive, close })
    },
  }
  const session = startFeed(feed, (s) => states.push(s))
  return { session, connections, current: () => states.at(-1)! }
}

test('validate OHLC, preserve missing volume and reject corrupt values', () => {
  expect(validBar(first)).toBe(true)
  for (const invalid of [
    { high: 4 },
    { low: 7 },
    { volume: -1 },
    { open: NaN },
    { time: 0 },
    { close: Infinity },
  ]) {
    expect(validBar({ ...first, ...invalid })).toBe(false)
  }
  expect(normalize([forming, first, { ...first, closed: false }], next)).toEqual([first, forming])
  expect(() => normalize([first, { ...forming, time: t + 120 }], next)).toThrow('Incomplete')
})
test('month boundaries use calendar months', () => {
  expect(nextUtcOpen('1M', t)).toBe(Date.UTC(2024, 2, 1) / 1000)
})
test('history stays historical until a fresh tick, ignores stale and out-of-order ticks', async () => {
  const f = fixture()
  await vi.advanceTimersByTimeAsync(0)
  const { receive } = f.connections[0]!
  receive({ candle: forming, observedAt: Date.now() - 20000 })
  expect(f.current().status).toBe('Historical')
  receive({ candle: { ...forming, close: 7 }, observedAt: Date.now() })
  receive({ candle: forming, observedAt: Date.now() - 1 })
  expect(f.current().status).toBe('Live')
  expect(f.current().bars.at(-1)?.close).toBe(7)
  await vi.advanceTimersByTimeAsync(15000)
  expect(f.current().status).toBe('Stale')
  f.session.stop()
})
test('closed candles stay final and a new interval appends once', async () => {
  const f = fixture()
  await vi.advanceTimersByTimeAsync(10000)
  const { receive } = f.connections[0]!
  receive({ candle: { ...forming, closed: true }, observedAt: Date.now() - 2 })
  receive({ candle: forming, observedAt: Date.now() - 1 })
  receive({ candle: { ...forming, time: t + 120 }, observedAt: Date.now() })
  expect(f.current().bars.map((b) => b.closed)).toEqual([true, true, false])
  f.session.stop()
})
test('a missing final update triggers backfill and old callbacks cannot affect the next session', async () => {
  const f = fixture()
  await vi.advanceTimersByTimeAsync(10000)
  const old = f.connections[0]!
  old.receive({ candle: { ...forming, time: t + 120 }, observedAt: Date.now() })
  expect(f.current().status).toBe('Stale')
  expect(old.signal.aborted).toBe(true)
  await vi.advanceTimersByTimeAsync(1300)
  expect(f.connections).toHaveLength(2)
  old.close()
  old.receive({ candle: forming, observedAt: Date.now() })
  expect(f.current().status).toBe('Historical')
  f.session.pause()
  await vi.advanceTimersByTimeAsync(60000)
  expect(f.connections).toHaveLength(2)
  f.session.resume()
  expect(f.connections).toHaveLength(3)
  f.session.stop()
})
test('unavailable history backs off, stops retrying and never invents bars', async () => {
  const f = fixture(async () => {
    throw Error('offline')
  })
  await vi.advanceTimersByTimeAsync(180000)
  expect(f.current()).toEqual({ status: 'Unavailable', bars: [] })
  expect(f.connections).toHaveLength(7)
  expect(vi.getTimerCount()).toBe(0)
  f.session.stop()
})

test('an early socket failure preserves the historical snapshot', async () => {
  const f = fixture()
  f.connections[0]!.close()
  await vi.advanceTimersByTimeAsync(0)
  expect(f.current()).toEqual({ bars: [first, forming], status: 'Disconnected' })
  f.session.stop()
})
