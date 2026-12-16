import type { krakenSocket } from './kraken'

export type Price = { price: number; observedAt: number; percent?: number; stale?: boolean }
export function metalPrice(base: string, raw: unknown, now: number): Price {
  const q = raw as Record<string, unknown>
  const observedAt = typeof q.updatedAt === 'string' ? Date.parse(q.updatedAt) : NaN
  if (
    q.currency !== 'USD' ||
    q.symbol !== base ||
    typeof q.price !== 'number' ||
    !Number.isFinite(q.price) ||
    q.price <= 0 ||
    !Number.isFinite(observedAt) ||
    observedAt > now + 5000 ||
    observedAt <= 0
  )
    throw Error('Invalid metal quote')
  return { price: q.price, observedAt, stale: now - observedAt > 90000 }
}

export function watchMarkets(
  publish: (quotes: Map<string, Price>) => void,
  connectForex?: typeof krakenSocket,
) {
  const rows = new Map<string, Price>()
  const due = new Map<string, number>()
  let controller: AbortController | undefined
  let failures = 0
  const timers = new Set<ReturnType<typeof setTimeout>>()
  function later(fn: () => void, delay: number) {
    const t = setTimeout(() => {
      timers.delete(t)
      fn()
    }, delay)
    timers.add(t)
  }
  function update(base: string, row: Price) {
    if (row.observedAt < (rows.get(base)?.observedAt ?? 0)) return
    rows.set(base, row)
    publish(new Map(rows))
  }
  function stale(...bases: string[]) {
    for (const base of bases) {
      const row = rows.get(base)
      if (row && !row.stale) update(base, { ...row, stale: true })
    }
  }
  async function poll(base: string, signal: AbortSignal) {
    if (signal.aborted) return
    const remaining = (due.get(base) ?? 0) - Date.now()
    if (remaining > 0) {
      later(() => void poll(base, signal), remaining)
      return
    }
    due.set(base, Date.now() + 30000)
    try {
      const res = await fetch('https://api.gold-api.com/price/' + base, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
        credentials: 'omit',
      })
      if (res.status >= 400 && res.status < 500) {
        due.set(base, Infinity)
        stale(base)
        return
      }
      if (!res.ok) throw Error('Quote unavailable')
      const data = await res.json()
      if (!signal.aborted) update(base, metalPrice(base, data, Date.now()))
    } catch {
      if (!signal.aborted) stale(base)
    }
    if (!signal.aborted) later(() => void poll(base, signal), 30000)
  }
  function ticker(signal: AbortSignal) {
    function lost() {
      stale('EUR', 'GBP')
      if (++failures <= 6) later(() => ticker(signal), Math.min(30000, 1000 * 2 ** (failures - 1)))
    }
    try {
      if (!connectForex) return
      connectForex(
        signal,
        { channel: 'ticker', symbol: ['EUR/USD', 'GBP/USD'] },
        (raw) => {
          const msg = JSON.parse(raw)
          if (msg.success === false) throw Error('Rejected')
          if (msg.channel !== 'ticker') return
          for (const q of msg.data) {
            const observedAt = Date.parse(q.timestamp)
            if (
              !['EUR/USD', 'GBP/USD'].includes(q.symbol) ||
              !Number.isFinite(observedAt) ||
              observedAt > Date.now() + 5000 ||
              !Number.isFinite(q.last) ||
              q.last <= 0 ||
              !Number.isFinite(q.change_pct)
            )
              continue
            failures = 0
            update(q.symbol.slice(0, 3), {
              price: q.last,
              percent: q.change_pct,
              observedAt,
              stale: Date.now() - observedAt > 90000,
            })
          }
        },
        lost,
      )
    } catch {
      lost()
    }
  }
  function stop() {
    controller?.abort()
    timers.forEach((t) => clearTimeout(t))
    timers.clear()
  }
  function sync() {
    stop()
    stale('XAU', 'XAG', 'EUR', 'GBP')
    if (document.hidden) return
    const { signal } = (controller = new AbortController())
    failures = 0
    ticker(signal)
    for (const [base, delay] of [
      ['XAU', 0],
      ['XAG', 1500],
    ] as const)
      if (due.get(base) !== Infinity) later(() => void poll(base, signal), delay)
  }
  const check = setInterval(() => {
    for (const [base, row] of rows) if (Date.now() - row.observedAt > 90000) stale(base)
  }, 1000)
  document.addEventListener('visibilitychange', sync)
  sync()
  return () => {
    stop()
    clearInterval(check)
    document.removeEventListener('visibilitychange', sync)
  }
}
