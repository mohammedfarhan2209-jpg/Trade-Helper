import type { EventRow } from './schedule'
export function readResult(raw: unknown, row: EventRow) {
  const data = raw as {
    status?: string
    Results?: {
      series?: { seriesID: string; data: { year: string; period: string; value: string }[] }[]
    }
  }
  const s = data?.Results?.series?.[0]
  if (
    data?.status !== 'REQUEST_SUCCEEDED' ||
    !s ||
    s.seriesID !== row.series ||
    !row.period ||
    !Array.isArray(s.data)
  )
    return
  function value(offset: number) {
    const d = new Date(row.period + '-01T00:00Z')
    d.setUTCMonth(d.getUTCMonth() - offset)
    const point = s!.data.find(
      (p) =>
        p.year === String(d.getUTCFullYear()) &&
        p.period === 'M' + String(d.getUTCMonth() + 1).padStart(2, '0'),
    )
    return point && /^\d+(\.\d+)?$/.test(point.value) ? Number(point.value) : NaN
  }
  function measure(i: number) {
    const current = value(i),
      prior = value(i + 1)
    if (!Number.isFinite(current)) return
    if (row.series === 'LNS14000000') return current.toFixed(1) + '%'
    if (!(prior > 0)) return
    if (row.series === 'CES0000000001')
      return Math.round((current - prior) * 1000).toLocaleString('en-US')
    return ((current / prior - 1) * 100).toFixed(1) + '%'
  }
  const actual = measure(0)
  if (actual)
    return {
      actual,
      previous: measure(1),
      updated: new Date().toISOString(),
      url: 'https://data.bls.gov/timeseries/' + row.series,
    }
}
export function watchResults(rows: EventRow[], publish: (events: EventRow[]) => void) {
  const controller = new AbortController()
  let running = false
  const attempts = new Map<string, number>()
  let requests: number[] = []
  function reserve(now: number) {
    const key = 'calendar:bls:requests'
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(stored) && stored.length >= requests.length)
        requests = stored.filter(Number.isFinite)
    } catch {
      /* Use the current tab's history if browser storage is blocked. */
    }
    requests = requests.filter((time) => time <= now && time > now - 86400000)
    if (requests.length >= 20) return false
    requests.push(now)
    try {
      localStorage.setItem(key, JSON.stringify(requests))
    } catch {
      /* optional */
    }
    return true
  }
  function accept(row: EventRow, result: NonNullable<ReturnType<typeof readResult>>) {
    Object.assign(row, result)
    const next = rows.find((candidate) => candidate.series === row.series && candidate.at! > row.at!)
    if (next && !next.actual) next.previous = result.actual
    publish([...rows])
  }
  async function poll() {
    if (document.hidden || running || controller.signal.aborted) return
    running = true
    try {
      for (const row of rows) {
        const now = Date.now()
        if (
          !row.series ||
          !row.at ||
          row.status ||
          row.actual ||
          row.at > now ||
          controller.signal.aborted
        )
          continue
        const key = 'calendar:bls:' + row.series + ':' + row.period
        try {
          const cached = JSON.parse(localStorage.getItem(key + ':data') ?? 'null')
          if (cached && Number.isFinite(cached.time) && cached.time >= row.at && cached.time <= now) {
            const result = readResult(cached.raw, row)
            if (result) {
              accept(row, { ...result, updated: new Date(cached.time).toISOString() })
              continue
            }
          }
        } catch {
          /* Ignore malformed or unavailable storage. */
        }
        if (now - row.at > 7 * 86400000) continue
        let last = attempts.get(key) ?? 0
        try {
          last = Math.max(last, Number(localStorage.getItem(key)) || 0)
        } catch {
          /* optional */
        }
        if (now - last < (now - row.at < 3600000 ? 900000 : 14400000)) continue
        if (!reserve(now)) continue
        attempts.set(key, now)
        try {
          localStorage.setItem(key, String(now))
        } catch {
          /* in-memory fallback */
        }
        try {
          const res = await fetch('https://api.bls.gov/publicAPI/v1/timeseries/data/' + row.series, {
            credentials: 'omit',
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
          })
          if (!res.ok) continue
          const raw = await res.json()
          const result = readResult(raw, row)
          if (result && !controller.signal.aborted) {
            try {
              localStorage.setItem(key + ':data', JSON.stringify({ time: now, raw }))
            } catch {
              /* optional */
            }
            accept(row, result)
          }
        } catch {
          /* retain awaiting status */
        }
      }
    } finally {
      running = false
    }
  }
  void poll()
  const timer = setInterval(poll, 60000)
  document.addEventListener('visibilitychange', poll)
  return () => {
    controller.abort()
    clearInterval(timer)
    document.removeEventListener('visibilitychange', poll)
  }
}
