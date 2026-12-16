// Public Spot experiment only. No import from the dashboard or production registry.
import { cryptoAssets } from '../packages/instruments'
import { nextUtcOpen, validBar, type Feed, type Interval } from '../packages/market-data'

export function binanceProbe(asset: (typeof cryptoAssets)[number], frame: Interval): Feed {
  const pair = asset + 'USDT'
  const interval = frame === '1M' ? frame : frame.toLowerCase()
  const nextOpen = (t: number) => nextUtcOpen(frame, t)
  function candle(row: unknown, closed: boolean) {
    if (
      !Array.isArray(row) ||
      !Number.isSafeInteger(row[0]) ||
      row[6] !== nextOpen(row[0] / 1000) * 1000 - 1
    )
      throw Error('Invalid boundary')
    const decimal = (value: unknown) => {
      if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value)) throw Error('Invalid decimal')
      return Number(value)
    }
    const bar = {
      time: row[0] / 1000,
      open: decimal(row[1]),
      high: decimal(row[2]),
      low: decimal(row[3]),
      close: decimal(row[4]),
      volume: decimal(row[5]),
      closed,
    }
    if (!validBar(bar)) throw Error('Invalid price or volume')
    return bar
  }
  return {
    pair,
    source: 'Binance Spot',
    nextOpen,
    async history(signal) {
      const response = await fetch(
        `https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=${interval}&limit=125`,
        { signal, credentials: 'omit', cache: 'no-store' },
      )
      if (!response.ok) throw Error('History HTTP ' + response.status)
      const rows: unknown = await response.json()
      if (!Array.isArray(rows) || !rows.length) throw Error('Missing history')
      // Only a subsequent bar proves completion in this snapshot.
      return rows.map((row, i) => candle(row, i < rows.length - 1))
    },
    subscribe(signal, receive, disconnect) {
      if (signal.aborted) return
      const socket = new WebSocket(
        `wss://data-stream.binance.vision/ws/${pair.toLowerCase()}@kline_${interval}`,
      )
      signal.addEventListener('abort', () => socket.close(), { once: true })
      socket.onclose = () => {
        if (!signal.aborted) disconnect()
      }
      socket.onerror = () => socket.close()
      socket.onmessage = ({ data }) => {
        if (signal.aborted) return
        try {
          const { e, E, s, k } = JSON.parse(data)
          if (
            e !== 'kline' ||
            s !== pair ||
            k.s !== pair ||
            k.i !== interval ||
            typeof k.x !== 'boolean' ||
            !Number.isSafeInteger(E)
          )
            throw Error('Unexpected event')
          receive({ observedAt: E, candle: candle([k.t, k.o, k.h, k.l, k.c, k.v, k.T], k.x) })
        } catch {
          socket.close()
        }
      }
    },
  }
}
