import { markets } from './markets'

// Keep local development and the private branch's wider universe independent.
export const publicCrypto = markets.filter((m) => m.group === 'Crypto').slice(0, 30)
export const publicForex = markets.filter((m) => m.group === 'Forex')
export const publicMetals = markets.filter((m) => m.group === 'Metals')

export const stocks = [
  ['NVDA', 'Nvidia'],
  ['AAPL', 'Apple'],
  ['MSFT', 'Microsoft'],
  ['GOOGL', 'Alphabet'],
  ['AMZN', 'Amazon'],
  ['AVGO', 'Broadcom'],
  ['META', 'Meta Platforms'],
  ['TSLA', 'Tesla'],
  ['WMT', 'Walmart'],
  ['NFLX', 'Netflix'],
] as const
export const listings = [
  ...publicCrypto.map((m) => ({
    category: 'Crypto',
    name: m.name,
    label: m.base + '/USDT',
    symbol: 'BINANCE:' + m.base + 'USDT',
    source: 'Binance spot',
  })),
  ...publicForex.map((m) => ({
    category: 'Forex',
    name: m.name,
    label: m.base + '/USD',
    symbol: 'FX_IDC:' + m.base + 'USD',
    source: 'ICE Data Services',
  })),
  ...stocks.map(([ticker, name]) => ({
    category: 'US stocks',
    name,
    label: ticker,
    symbol: 'NASDAQ:' + ticker,
    source: 'Cboe One · USD',
  })),
]
