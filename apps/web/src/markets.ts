import { intervals, type Candle } from '../../../packages/market-data'
import { cryptoAssets, metals, forex } from '../../../packages/instruments'

export const frames = intervals
export type Frame = (typeof frames)[number]
export type Bar = Pick<Candle, 'time' | 'open' | 'high' | 'low' | 'close' | 'volume'>
export type Snapshot = { bars: Bar[]; day: Bar; spark: number[] }

const names =
  'Bitcoin|Ethereum|BNB|XRP|Solana|TRON|Hyperliquid|Zcash|Dogecoin|Chainlink|Cardano|Stellar|Bitcoin Cash|Litecoin|NEAR Protocol|Avalanche|Uniswap|Sui|Hedera|Shiba Inu|Bittensor|Quant|Pepe|Aave|Ethena|JUST|Aster|Ondo|Sky|Polkadot|Morpho|Algorand|Pump.fun|Internet Computer|Worldcoin|Ethereum Classic|Arbitrum|Polygon|Jupiter|Midnight|Render|Cosmos Hub|Injective|PancakeSwap|LayerZero|Ether.fi|Dash|Starknet|Filecoin|Pyth Network|Gold|Silver|Euro|British Pound'.split(
    '|',
  )
export const markets = [...cryptoAssets, ...metals, ...forex].map((id, index) => {
  const [base, quote = 'USDT'] = id.split('/') as [string, string?]
  return {
    base,
    quote,
    name: names[index]!,
    index,
    group:
      index < cryptoAssets.length
        ? 'Crypto'
        : index < cryptoAssets.length + metals.length
          ? 'Metals'
          : 'Forex',
  }
})
export type Market = (typeof markets)[number]
export const pair = (m: Market) => m.base + '/' + m.quote
export const defaults = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'XAU', 'XAG', 'EUR', 'GBP']
export const change = (b: Bar) => (b.close / b.open - 1) * 100
export function digits(price: number) {
  return price >= 10 ? 2 : price >= 1 ? 5 : Math.max(5, 3 - Math.floor(Math.log10(price)))
}
export const formatter = (price: number) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits(price),
    maximumFractionDigits: digits(price),
  }).format
