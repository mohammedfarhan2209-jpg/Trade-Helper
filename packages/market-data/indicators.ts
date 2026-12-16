import type { Candle } from './index'

export type Average = { period: number; enabled: boolean; color: string; width: 1 | 2 | 3 | 4 }
export type Settings = { averages: Average[]; volume: boolean }
export const defaults: Settings = {
  volume: true,
  averages: [9, 15, 20, 50, 100, 200].map((period, i) => ({
    period,
    enabled: i < 2,
    width: 2,
    color: ['#f7bc55', '#70aaff', '#c18fff', '#53dcba', '#f784aa', '#edf2fa'][i]!,
  })),
}
export function validPeriod(n: number) {
  return Number.isInteger(n) && n >= 1 && n <= 1000
}
export function parseSettings(text: string | null): Settings {
  try {
    const value = JSON.parse(text ?? 'null')
    if (
      typeof value?.volume === 'boolean' &&
      Array.isArray(value.averages) &&
      value.averages.length <= 12 &&
      value.averages.every(
        (a: Average) =>
          validPeriod(a.period) &&
          typeof a.enabled === 'boolean' &&
          typeof a.color === 'string' &&
          /^#[a-f\d]{6}$/i.test(a.color) &&
          [1, 2, 3, 4].includes(a.width),
      ) &&
      new Set(value.averages.map((a: Average) => a.period)).size === value.averages.length
    )
      return value
  } catch {
    /* Invalid browser data must not break the chart. */
  }
  return defaults
}

// Seed with the first period's simple mean. A forming candle always starts from
// the preceding EMA so repeated updates do not double count the same interval.
export function emaAt(
  rows: readonly Pick<Candle, 'close'>[],
  period: number,
  index: number,
  previous?: number,
) {
  if (!validPeriod(period)) throw Error('Invalid EMA period')
  if (index + 1 < period) return undefined
  if (index + 1 === period) {
    let total = 0
    for (let i = 0; i < period; i++) total += rows[i]!.close
    return total / period
  }
  if (previous === undefined) throw Error('Missing previous EMA')
  return previous + (rows[index]!.close - previous) * (2 / (period + 1))
}
export function ema(rows: readonly Pick<Candle, 'close'>[], period: number) {
  const values: (number | undefined)[] = []
  for (let i = 0; i < rows.length; i++) values.push(emaAt(rows, period, i, values[i - 1]))
  return values
}

export function volumePoint(b: Pick<Candle, 'open' | 'close' | 'volume' | 'time'>) {
  return b.volume === undefined
    ? { time: b.time }
    : { time: b.time, value: b.volume, color: b.close >= b.open ? '#24c69a99' : '#fa607399' }
}
