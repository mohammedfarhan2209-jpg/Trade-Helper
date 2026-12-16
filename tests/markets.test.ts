import { expect, test } from 'vitest'
import { monthly } from '../packages/market-data/kraken'
import { metalPrice } from '../packages/market-data/quotes'

test('month aggregation ignores incomplete leading history and keeps leap day', () => {
  const days = Array.from({ length: 31 }, (_, i) => ({
    time: Date.UTC(2024, 0, 31 + i) / 1000,
    open: 10 + i,
    high: 12 + i,
    low: 9 + i,
    close: 11 + i,
    volume: 2,
    closed: i !== 30,
  }))
  expect(monthly(days)).toEqual([
    {
      time: Date.UTC(2024, 1, 1) / 1000,
      open: 11,
      high: 41,
      low: 10,
      close: 40,
      volume: 58,
      closed: true,
    },
    days[30],
  ])
  expect(() => monthly(days.filter((_, i) => i !== 10))).toThrow('Incomplete')
})
test('metal quotes preserve provider time and reject other instruments, currencies and bad values', () => {
  const now = Date.now()
  const quote = { symbol: 'XAG', price: 34.42, currency: 'USD', updatedAt: new Date(now).toISOString() }
  expect(metalPrice('XAG', quote, now)).toEqual({ price: 34.42, observedAt: now, stale: false })
  expect(metalPrice('XAG', quote, now + 91000).stale).toBe(true)
  for (const invalid of [
    { price: 0 },
    { price: Infinity },
    { symbol: 'XAU' },
    { currency: 'GBP' },
    { updatedAt: 'invalid' },
    { updatedAt: new Date(now + 60000).toISOString() },
  ])
    expect(() => metalPrice('XAG', { ...quote, ...invalid }, now)).toThrow()
})
