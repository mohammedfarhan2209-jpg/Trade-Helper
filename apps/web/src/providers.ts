import type { Feed } from '../../../packages/market-data'
import type { Market, Frame } from './markets'

// Register only explicitly approved providers. No fallback to demo or another instrument.
type Adapter = (market: Market, frame: Frame) => Feed | undefined
const adapters: Partial<Record<Market['group'], Adapter>> = {}
export function feedFor(market: Market, frame: Frame) {
  return adapters[market.group]?.(market, frame)
}

export const showSamples = import.meta.env.DEV || import.meta.env.MODE === 'demo'
