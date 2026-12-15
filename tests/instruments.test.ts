import { expect, test } from 'vitest'
import { cryptoAssets, metals, forex } from '../packages/instruments'

test('crypto list contains exactly 50 different assets', () => {
  expect(cryptoAssets).toHaveLength(50)
  expect(new Set(cryptoAssets).size).toBe(50)
})

test('only the specified metals and forex pairs are configured', () => {
  expect(metals).toEqual(['XAU/USD', 'XAG/USD'])
  expect(forex).toEqual(['EUR/USD', 'GBP/USD'])
})
