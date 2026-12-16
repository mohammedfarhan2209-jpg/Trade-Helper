import { zones } from '../../../packages/calendar'
import { listings, publicMetals } from './publicMarkets'

export const intervals = {
  '1m': '1',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '240',
  '1D': 'D',
  '1W': 'W',
}
export const instruments = [
  ...listings,
  ...publicMetals.map((m) => ({
    name: m.name,
    label: m.base + '/USD',
    category: 'Metals',
    source: 'Gold API',
    symbol: m.base,
  })),
]
export const prefKey = 'trade-helper:public:v1'
export type Preferences = {
  theme: 'dark' | 'light'
  zone: keyof typeof zones
  interval: keyof typeof intervals
  active: string
  saved: string[]
}
export function parseSettings(raw: unknown): Preferences {
  const values = (raw ?? {}) as Partial<Preferences>
  return {
    theme: values.theme === 'light' ? 'light' : 'dark',
    zone: values.zone && Object.hasOwn(zones, values.zone) ? values.zone : 'IST',
    interval: values.interval && Object.hasOwn(intervals, values.interval) ? values.interval : '1h',
    active: listings.find((m) => m.symbol === values.active)?.symbol ?? listings[0]!.symbol,
    saved: Array.isArray(values.saved)
      ? [...new Set(values.saved.filter((id) => instruments.some((m) => m.symbol === id)))]
      : [],
  }
}
export function initialSettings() {
  try {
    return parseSettings(JSON.parse(localStorage.getItem(prefKey) ?? '{}'))
  } catch {
    return parseSettings({})
  }
}
export function moveSymbol(ids: string[], index: number, offset: number) {
  const next = index + offset
  if (next < 0 || next >= ids.length || !ids[index]) return ids
  const result = ids.slice()
  result.splice(next, 0, ...result.splice(index, 1))
  return result
}
