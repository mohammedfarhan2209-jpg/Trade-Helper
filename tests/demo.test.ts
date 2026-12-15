import { test, expect } from 'vitest'
import { aggregate, simulate } from '../apps/web/src/demo'
import { markets, frames } from '../apps/web/src/markets'

test('all 54 simulated markets share valid prices across the eight frames', () => {
  for (const m of markets) {
    const snapshots = simulate(m)
    expect(m.name).toBeTruthy()
    for (const f of frames) {
      const { bars, day } = snapshots[f]
      expect(bars.at(-1)?.close).toBe(day.close)
      expect(
        bars.every(
          (b, i) =>
            b.low > 0 &&
            b.low <= Math.min(b.close, b.open) &&
            b.high >= Math.max(b.open, b.close) &&
            (!i || (b.time > bars[i - 1]!.time && b.open === bars[i - 1]!.close)),
        ),
      ).toBe(true)
    }
  }
})
test('UTC calendar boundaries include leap dates and start weeks on Monday', () => {
  const input = ['2024-02-29', '2024-03-01', '2024-03-03', '2024-03-04'].map((s, i) => ({
    time: Date.parse(s) / 1000,
    open: i + 1,
    close: i + 2,
    high: i + 3,
    low: i,
  }))
  expect(aggregate(input, '1W')[0]).toEqual({
    time: Date.parse('2024-02-26') / 1000,
    open: 1,
    high: 5,
    low: 0,
    close: 4,
  })
  expect(aggregate(input, '1M')[1]).toEqual({
    time: Date.parse('2024-03-01') / 1000,
    open: 2,
    high: 6,
    low: 1,
    close: 5,
  })
})
