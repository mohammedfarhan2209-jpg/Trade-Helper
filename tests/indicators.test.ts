import { test, expect } from 'vitest'
import { ema, emaAt, volumePoint, parseSettings, defaults } from '../packages/market-data/indicators'
const rows = [2, 5, 8, 1, 9].map((close) => ({ close }))
test('EMA uses the first complete simple mean, then exponential smoothing', () => {
  expect(ema(rows, 3)).toEqual([undefined, undefined, 5, 3, 6])
  expect(ema(rows, 1)).toEqual([2, 5, 8, 1, 9])
  expect(ema(rows, 9).every((v) => v === undefined)).toBe(true)
  expect(() => ema(rows, 0)).toThrow()
})
test('all presets and custom periods preserve a constant and respond to one step', () => {
  for (const p of [9, 15, 20, 50, 100, 200, 377, 1000]) {
    const data = Array.from({ length: p }, () => ({ close: 10 }))
    data.push({ close: 15 })
    expect(ema(data, p).at(-1)).toBeCloseTo(10 + 10 / (p + 1), 12)
    data[p] = { close: 20 }
    expect(emaAt(data, p, p, 10)).toBeCloseTo(10 + 20 / (p + 1), 12)
  }
})
test('zero volume is distinct from missing volume and price direction controls color', () => {
  const b = { time: 1, open: 10, close: 11 }
  expect(volumePoint(b)).toEqual({ time: 1 })
  expect(volumePoint({ ...b, volume: 0 })).toMatchObject({ value: 0, color: '#24c69a99' })
  expect(volumePoint({ ...b, close: 9, volume: 4.25 })).toMatchObject({
    value: 4.25,
    color: '#fa607399',
  })
})
test('corrupt, duplicate and unsafe settings fall back to defaults', () => {
  expect(parseSettings('{bad')).toBe(defaults)
  for (const a of [{ color: 'red' }, { period: -2 }, { width: 9 }, { enabled: 1 }, { period: 15 }]) {
    const averages = [{ ...defaults.averages[0], ...a }, defaults.averages[1]]
    expect(parseSettings(JSON.stringify({ averages, volume: true }))).toBe(defaults)
  }
  expect(parseSettings('{"averages":[],"volume":false}')).toEqual({ averages: [], volume: false })
})
