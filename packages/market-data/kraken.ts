import {
  FeedBlocked,
  nextUtcOpen,
  normalize,
  validBar,
  type Candle,
  type Feed,
  type Interval,
} from './index'

const minutes = { '1m': 1, '5m': 5, '15m': 15, '1h': 60, '4h': 240, '1D': 1440, '1W': 10080, '1M': 1440 }
type Base = 'EUR' | 'GBP'
const dayNext = (time: number) => nextUtcOpen('1D', time)

export function monthly(days: Candle[]) {
  const bars: Candle[] = []
  for (const day of normalize(days, dayNext)) {
    const d = new Date(day.time * 1000)
    const time = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000
    const last = bars.at(-1)
    if (last?.time !== time) {
      if (day.time !== time) continue // discard a partial leading month
      bars.push({ ...day, time, closed: false })
    } else {
      last.high = Math.max(last.high, day.high)
      last.low = Math.min(last.low, day.low)
      last.close = day.close
      last.volume =
        last.volume === undefined || day.volume === undefined ? undefined : last.volume + day.volume
    }
    bars.at(-1)!.closed = day.closed && dayNext(day.time) === nextUtcOpen('1M', time)
  }
  return bars
}

export function krakenSocket(
  signal: AbortSignal,
  params: object,
  receive: (data: string) => void,
  disconnect: () => void,
) {
  const ws = new WebSocket('wss://ws.kraken.com/v2')
  let timeout = setTimeout(() => ws.close(), 15000)
  const stop = () => {
    clearTimeout(timeout)
    ws.close()
  }
  signal.addEventListener('abort', stop, { once: true })
  ws.onopen = () => {
    if (!signal.aborted) ws.send(JSON.stringify({ method: 'subscribe', params }))
  }
  ws.onmessage = ({ data }) => {
    if (signal.aborted) return
    clearTimeout(timeout)
    timeout = setTimeout(() => ws.close(), 15000)
    try {
      receive(data)
    } catch {
      stop()
    }
  }
  ws.onerror = stop
  ws.onclose = () => {
    clearTimeout(timeout)
    if (!signal.aborted) disconnect()
  }
}

let nextRequest = 0
async function throttle(signal: AbortSignal) {
  while (nextRequest > Date.now()) {
    await new Promise((resolve) => setTimeout(resolve, nextRequest - Date.now()))
    signal.throwIfAborted()
  }
  nextRequest = Date.now() + 1050
}

export function krakenFeed(base: Base, frame: Interval): Feed {
  const pair = base + '/USD',
    interval = minutes[frame]
  const nextOpen = (t: number) => nextUtcOpen(frame, t)
  let days: Candle[] = []
  return {
    pair,
    source: 'Kraken Spot',
    nextOpen,
    tradeDriven: true,
    async history(signal) {
      await throttle(signal)
      const res = await fetch(
        `https://api.kraken.com/0/public/OHLC?pair=${base}USD&interval=${interval}`,
        { signal, credentials: 'omit' },
      )
      if (res.status >= 400 && res.status < 500) throw new FeedBlocked('Kraken request blocked')
      if (!res.ok) throw Error('Kraken unavailable')
      const payload = await res.json()
      signal.throwIfAborted()
      if (payload.error?.length) throw new FeedBlocked('Kraken rejected request')
      const rows: unknown = payload.result?.['Z' + base + 'ZUSD']
      if (!Array.isArray(rows) || !rows.length) throw Error('Missing history')
      const bars = rows.map((row, i) => {
        if (
          !Array.isArray(row) ||
          !Number.isSafeInteger(row[0]) ||
          row[0] % (interval * 60) !== 0 ||
          row.length < 8 ||
          !row.slice(1, 7).every((v) => typeof v === 'string' && /^\d+(\.\d+)?$/.test(v))
        )
          throw Error('Invalid Kraken candle')
        return {
          time: row[0],
          open: +row[1],
          high: +row[2],
          low: +row[3],
          close: +row[4],
          volume: +row[6],
          closed: i < rows.length - 1,
        }
      })
      if (frame !== '1M') return bars
      days = bars
      return monthly(days)
    },
    subscribe(signal, receive, disconnect) {
      krakenSocket(
        signal,
        { channel: 'ohlc', symbol: [pair], interval, snapshot: false },
        (raw) => {
          const msg = JSON.parse(raw)
          if (msg.success === false) throw Error('Subscription rejected')
          if (msg.channel !== 'ohlc' || msg.type !== 'update') return
          const observedAt = Date.parse(msg.timestamp)
          for (const k of msg.data) {
            if (k.symbol !== pair || k.interval !== interval) continue
            const time = Date.parse(k.interval_begin) / 1000
            const bar = {
              time,
              open: k.open,
              high: k.high,
              low: k.low,
              close: k.close,
              volume: k.volume,
              closed: false,
            }
            if (
              !validBar(bar) ||
              time % (interval * 60) !== 0 ||
              time * 1000 > observedAt ||
              observedAt >= (time + interval * 60) * 1000
            )
              continue
            if (frame !== '1M') receive({ candle: bar, observedAt })
            else if (days.length) {
              // Exchange updates contain today's running totals. Always replace today's entire contribution.
              if (time !== days.at(-1)!.time) {
                disconnect()
                return
              }
              receive({ candle: monthly([...days.slice(0, -1), bar]).at(-1)!, observedAt })
            }
          }
        },
        disconnect,
      )
    },
  }
}
