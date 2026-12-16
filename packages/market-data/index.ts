// Candle boundaries are UTC seconds. Transport and observation times are epoch milliseconds.
export type Candle = {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume?: number
  closed: boolean
}
export type Tick = { candle: Candle; observedAt: number }
export class FeedBlocked extends Error {}
export type Feed = {
  tradeDriven?: boolean
  source: string
  pair: string
  nextOpen: (time: number) => number
  history: (signal: AbortSignal) => Promise<Candle[]>
  subscribe: (signal: AbortSignal, receive: (tick: Tick) => void, disconnect: () => void) => void
}
export type State = {
  bars: Candle[]
  status:
    'Quiet' | 'Connecting' | 'Historical' | 'Live' | 'Stale' | 'Disconnected' | 'Paused' | 'Unavailable'
  updatedAt?: number
}

export function validBar(b: Candle) {
  return (
    Number.isSafeInteger(b.time) &&
    b.time > 0 &&
    typeof b.closed === 'boolean' &&
    [b.open, b.high, b.low, b.close].every((p) => Number.isFinite(p) && p > 0) &&
    b.low <= Math.min(b.open, b.close) &&
    b.high >= Math.max(b.open, b.close) &&
    (b.volume === undefined || (Number.isFinite(b.volume) && b.volume >= 0))
  )
}

export function normalize(rows: Candle[], next: Feed['nextOpen']) {
  if (!rows.length || rows.length > 5000) throw Error('Invalid history size')
  const unique = new Map<number, Candle>()
  for (const row of rows) {
    if (!validBar(row)) throw Error('Invalid candle')
    if (!unique.get(row.time)?.closed || row.closed) unique.set(row.time, row)
  }
  const bars = [...unique.values()].sort((a, b) => a.time - b.time)
  for (let i = 1; i < bars.length; i++) {
    const previous = bars[i - 1]!
    if (!previous.closed || next(previous.time) !== bars[i]!.time) throw Error('Incomplete history')
  }
  return bars
}

// One session owns one pair and interval. Each reconnect obtains a fresh history window.
export function startFeed(feed: Feed, publish: (state: State) => void) {
  let state: State = { status: 'Connecting', bars: [] }
  let timer: ReturnType<typeof setTimeout>
  let active: AbortController | undefined
  let stopped = false
  let failures = 0
  const publishState = (status: State['status']) => {
    state = { ...state, status }
    publish(state)
  }
  function cancel() {
    clearTimeout(timer)
    active?.abort()
  }
  function connect() {
    if (stopped) return
    cancel()
    const controller = new AbortController()
    active = controller
    const { signal } = controller
    let ready = false
    let streamLost = false
    function drop(reason: State['status'] = 'Disconnected', retry = true) {
      if (signal.aborted) return
      cancel()
      publishState(reason)
      if (retry && ++failures <= 6) {
        const delay = Math.min(30000, 1000 * 2 ** (failures - 1))
        timer = setTimeout(connect, delay + Math.random() * 250)
      }
    }
    function deadline() {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (feed.tradeDriven && ready) publishState('Quiet')
        else drop(state.bars.length ? 'Stale' : 'Unavailable')
      }, 15000)
    }
    function receive({ candle, observedAt }: Tick) {
      if (signal.aborted || !ready) return
      const age = Date.now() - observedAt
      if (
        !validBar(candle) ||
        !Number.isSafeInteger(observedAt) ||
        age > 15000 ||
        age < -5000 ||
        candle.time * 1000 > observedAt ||
        observedAt <= (state.updatedAt ?? 0)
      )
        return
      const last = state.bars.at(-1)!
      if (candle.time < last.time || (candle.time === last.time && last.closed)) return
      const append = candle.time > last.time
      if (append && (!last.closed || feed.nextOpen(last.time) !== candle.time)) {
        drop('Stale')
        return
      }
      const bars = append ? state.bars.slice(-4999) : state.bars.slice(0, -1)
      bars.push(candle)
      state = { bars, updatedAt: observedAt, status: 'Live' }
      failures = 0
      deadline()
      publish(state)
    }
    publishState('Connecting')
    deadline()
    void (async () => {
      try {
        // Ignore pre-snapshot ticks. The next complete candle update can replace the open bar.
        try {
          feed.subscribe(signal, receive, () => {
            streamLost = true
            if (ready) drop()
          })
        } catch {
          streamLost = true
        }
        if (signal.aborted) return
        const history = await feed.history(signal)
        if (signal.aborted) return
        const bars = normalize(history, feed.nextOpen)
        if (bars.at(-1)!.time * 1000 > Date.now() + 5000) throw Error('Future history')
        state = { bars, status: 'Historical' }
        if (streamLost) return drop()
        ready = true
        deadline()
        publish(state)
      } catch (error) {
        drop(state.bars.length ? 'Disconnected' : 'Unavailable', !(error instanceof FeedBlocked))
      }
    })()
  }
  connect()
  return {
    pause() {
      if (!stopped) {
        cancel()
        publishState('Paused')
      }
    },
    resume() {
      if (state.status === 'Paused') connect()
    },
    retry() {
      failures = 0
      connect()
    },
    stop() {
      stopped = true
      cancel()
    },
  }
}

export const intervals = ['1m', '5m', '15m', '1h', '4h', '1D', '1W', '1M'] as const
export type Interval = (typeof intervals)[number]

// For continuous UTC markets only. Session-based providers supply their own calendar.
export function nextUtcOpen(frame: Interval, time: number) {
  if (frame === '1M') {
    const date = new Date(time * 1000)
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / 1000
  }
  return (
    time + { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1D': 86400, '1W': 604800 }[frame]
  )
}
