import { useState, useEffect } from 'react'
import { dateKey, zones, status } from '../../../packages/calendar'
import { schedule } from '../../../packages/calendar/schedule'
import { classify, validLink, type Bulletin } from '../../../packages/news'
import type { Preferences } from './preferences'
import { listings } from './publicMarkets'
import { Widget } from './Widget'

let cached: Bulletin | undefined
export function News({ prefs }: { prefs: Preferences }) {
  const [tab, select] = useState('Markets')
  const [data, set] = useState(cached)
  const [failed, fail] = useState(false)
  const [now, tick] = useState(Date.now)
  const market = listings.find((m) => m.symbol === prefs.active)!
  const zone = zones[prefs.zone]
  const format = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: zone,
  })
  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      if (document.hidden) return
      tick(Date.now())
      if (cached && Date.now() - cached.checked < 600000) return
      try {
        const res = await fetch('/api/news', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(13000)]),
          credentials: 'omit',
        })
        if (!res.ok) throw Error()
        const body: Bulletin = await res.json()
        if (!body.stories?.length || !Array.isArray(body.missing) || !Number.isFinite(body.checked))
          throw Error()
        body.stories = body.stories.filter(
          (s) => validLink(s.url, s.source) && typeof s.title === 'string' && Number.isFinite(s.time),
        )
        if (!controller.signal.aborted) {
          cached = body
          set(body)
          fail(false)
        }
      } catch {
        if (!controller.signal.aborted) fail(true)
      }
    }
    void refresh()
    const timer = setInterval(refresh, 600000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const stories = (data?.stories ?? []).filter((s) =>
    tab === 'Today'
      ? dateKey(s.time, zone) === dateKey(now, zone)
      : tab === 'Breaking'
        ? now - s.time <= 3600000
        : true,
  )
  const relevant = (s: (typeof stories)[number]) =>
    classify(s).markets.some((m) => m === market.category || m === market.label)
  stories.sort((a, b) => Number(relevant(b)) - Number(relevant(a)))
  return (
    <>
      <div className="tabs">
        {['Markets', 'Official', 'Today', 'Breaking', 'Upcoming'].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Markets' ? (
        <>
          <h3>{market.label} headlines</h3>
          <p>
            Coverage and publication times are provided by TradingView. Some symbols have limited
            coverage.
          </p>
          <Widget
            type="timeline"
            config={{
              colorTheme: prefs.theme,
              displayMode: 'regular',
              feedMode: 'symbol',
              symbol: market.symbol,
            }}
          />
        </>
      ) : tab === 'Upcoming' ? (
        <>
          <p>Next scheduled announcements · {prefs.zone}</p>
          {schedule
            .filter((r) => r.at && status(r, now) === 'Scheduled')
            .slice(0, 8)
            .map((r) => (
              <a
                className="story"
                key={r.name + r.date}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <small>
                  {r.source} · {format.format(r.at)} · {r.currency}
                </small>
                {r.name} ↗
              </a>
            ))}
          {!schedule.some((r) => r.at && status(r, now) === 'Scheduled') && (
            <p>No upcoming confirmed times.</p>
          )}
        </>
      ) : (
        <>
          <p>
            {tab === 'Breaking' ? 'Official announcements in the past hour. ' : ''}Selected official
            sources · {prefs.zone} · Related markets are estimates.{' '}
            {data && 'Checked ' + format.format(data.checked)}
          </p>
          {failed && (
            <p role="status">Official feeds unavailable. {data && 'Showing saved headlines.'}</p>
          )}
          {!!data?.missing.length && <p>Unavailable sources · {data.missing.join(', ')}</p>}
          {!failed && !data && <p>Checking official releases…</p>}
          {data && !stories.length && <p>No announcements in this period.</p>}
          {stories.map((s) => {
            const info = classify(s)
            return (
              <a className="story" key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                <small>
                  {s.source} · {format.format(s.time)}
                </small>
                {s.title} ↗
                <small>
                  {info.topic} · {info.markets.join(' · ')}
                </small>
              </a>
            )
          })}
        </>
      )}
    </>
  )
}
