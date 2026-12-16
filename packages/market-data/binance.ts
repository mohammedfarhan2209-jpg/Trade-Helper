import { cryptoAssets } from '../instruments'
import { FeedBlocked, nextUtcOpen, validBar, type Feed, type Interval } from './index'

export function binanceSpot(asset: (typeof cryptoAssets)[number], frame: Interval): Feed {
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
    pair: asset + '/USDT',
    source: 'Binance Spot',
    nextOpen,
    async history(signal) {
      const response = await fetch(
        `https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=${interval}&limit=1000`,
        { signal, credentials: 'omit', cache: 'no-store' },
      )
      if (response.status >= 400 && response.status < 500)
        throw new FeedBlocked('History blocked ' + response.status)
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

const decimal = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value)) throw Error('Invalid decimal')
  return Number(value)
}

export type Quote = { day: ReturnType<typeof readDay>; observedAt: number }
function readDay(data: Record<string, unknown>, observedAt: number) {
  const day = {
    time: Math.floor(observedAt / 1000),
    open: decimal(data.o),
    high: decimal(data.h),
    low: decimal(data.l),
    close: decimal(data.c),
  }
  if (!validBar({ ...day, closed: false })) throw Error('Invalid ticker')
  return day
}

export function miniTicker(raw: string, allowed: Set<string>, now: number) {
  const { stream, data } = JSON.parse(raw)
  const { s, E, e } = data
  if (
    typeof s !== 'string' ||
    !s.endsWith('USDT') ||
    !allowed.has(s.slice(0, -4)) ||
    stream !== s.toLowerCase() + '@miniTicker' ||
    e !== '24hrMiniTicker' ||
    !Number.isSafeInteger(E) ||
    now - E > 15000 ||
    E > now + 5000
  )
    return
  return { asset: s.slice(0, -4), quote: { day: readDay(data, E), observedAt: E } }
}

// One combined stream for the selected asset and watchlist. Quotes only arrive on changes.
export function subscribeQuotes(assets: string[], publish: (quotes: Map<string, Quote>) => void) {
  const allowed = new Set(cryptoAssets.filter((asset) => assets.includes(asset)))
  if (!allowed.size) return
  const streams = Array.from(allowed, (asset) => asset.toLowerCase() + 'usdt@miniTicker').join('/')
  const rows = new Map<string, Quote>()
  let socket: WebSocket | undefined
  let timer: ReturnType<typeof setTimeout>
  let failures = 0
  function clear() {
    clearTimeout(timer)
    const previous = socket
    socket = undefined
    previous?.close()
    rows.clear()
    publish(new Map())
  }
  function reconnect() {
    clear()
    if (++failures <= 6)
      timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** (failures - 1)) + Math.random() * 250)
  }
  function connect() {
    if (document.hidden) return
    let ws: WebSocket
    try {
      ws = new WebSocket('wss://data-stream.binance.vision/stream?streams=' + streams)
    } catch {
      reconnect()
      return
    }
    socket = ws
    ws.onclose = () => {
      if (socket === ws) reconnect()
    }
    ws.onerror = () => ws.close()
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      try {
        const tick = miniTicker(data, allowed, Date.now())
        if (!tick || tick.quote.observedAt <= (rows.get(tick.asset)?.observedAt ?? 0)) return
        failures = 0
        rows.set(tick.asset, tick.quote)
        publish(new Map(rows))
      } catch {
        ws.close()
      }
    }
  }
  function sync() {
    clear()
    failures = 0
    connect()
  }
  document.addEventListener('visibilitychange', sync)
  const expiry = setInterval(() => {
    let changed = false
    for (const [asset, q] of rows)
      if (Date.now() - q.observedAt > 60000) {
        rows.delete(asset)
        changed = true
      }
    if (changed) publish(new Map(rows))
  }, 1000)
  connect()
  return () => {
    document.removeEventListener('visibilitychange', sync)
    clearInterval(expiry)
    clear()
  }
}
