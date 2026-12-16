import { cryptoAssets } from '../../../packages/instruments'
import { binanceSpot } from '../../../packages/market-data/binance'
import type { Market, Frame } from './markets'

export const localSpot = import.meta.env.DEV && import.meta.env.MODE === 'binance'
export const showSamples = !localSpot && (import.meta.env.DEV || import.meta.env.MODE === 'demo')
export function feedFor(market: Market, frame: Frame) {
  if (!localSpot || market.group !== 'Crypto' || market.quote !== 'USDT') return
  const asset = cryptoAssets.find((s) => s === market.base)
  if (asset) return binanceSpot(asset, frame)
}
