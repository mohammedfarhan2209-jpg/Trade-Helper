import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  PanelRight,
  Star,
  Plus,
  X,
  ChartCandlestick,
  List,
  ChevronDown,
  FlaskConical,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Clock3,
} from 'lucide-react'
import { subscribeQuotes, type Quote } from '../../../packages/market-data/binance'
import { watchMarkets, type Price } from '../../../packages/market-data/quotes'
import { localMarkets, localSpot, showSamples } from './providers'
import { useFeed } from './useFeed'
import { Chart } from './Chart'
import {
  markets,
  pair,
  defaults,
  formatter,
  change,
  type Frame,
  type Market,
  type Snapshot,
} from './markets'
import './style.css'

import { PrivateSession, SignOut } from './PrivateSession'
const isPrivate = import.meta.env.MODE === 'private'
if (isPrivate) document.title = 'Trade Helper · Private dashboard'
const preview = import.meta.env.MODE === 'demo'
if (preview) document.title = 'Trade Helper · v0.1.0 preview · Simulated data'

type Demo = typeof import('./demo')
const cache = new Map<string, Record<Frame, Snapshot>>()
const summaries = new Map<string, Pick<Snapshot, 'day' | 'spark'>>()
function summary(demo: Demo | undefined, m: Market) {
  if (!demo) return
  if (!summaries.has(m.base)) {
    const { day, spark } = sample(demo, m)!['1h']
    summaries.set(m.base, { day, spark })
  }
  return summaries.get(m.base)
}
function sample(demo: Demo | undefined, m: Market) {
  if (!demo) return
  if (!cache.has(m.base)) {
    if (cache.size >= 3) cache.delete(cache.keys().next().value!)
    cache.set(m.base, demo.simulate(m))
  }
  return cache.get(m.base)
}
const symbols: Record<string, [string, string]> = {
  BTC: ['₿', '#fa961b'],
  ETH: ['♦', '#637dea'],
  BNB: ['❖', '#e7b423'],
  XRP: ['✕', '#343d49'],
  DOGE: ['Ð', '#c5a143'],
  EUR: ['€', '#305db5'],
  GBP: ['£', '#ba4059'],
  XAU: ['Au', '#e2b85b'],
  XAG: ['Ag', '#bdc7d4'],
}
function Coin({ m }: { m: Market }) {
  const [symbol, bg] = symbols[m.base] ?? [m.base.slice(0, 1), '#46597d']
  return (
    <span aria-hidden className={'coin ' + m.base} style={{ backgroundColor: bg }}>
      {m.base === 'SOL' ? <i /> : symbol}
    </span>
  )
}
const pct = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(2) + '%'
function Spark({ values }: { values: number[] }) {
  const low = Math.min(...values),
    range = Math.max(...values) - low
  const points = values.map((n, i) => i + ',' + (27 - ((n - low) / (range || 1)) * 24)).join(' ')
  return (
    <svg className="spark" viewBox="0 0 96 30" preserveAspectRatio="none" aria-hidden>
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="1.35"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
    </svg>
  )
}
function Picker({
  close,
  choose,
  add,
  watch,
  toggle,
}: {
  close: () => void
  choose: (m: Market) => void
  add: boolean
  watch: string[]
  toggle: (m: Market) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [q, query] = useState('')
  const [group, filter] = useState('All')
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const results = markets.filter(
    (m) =>
      (group === 'All' || m.group === group) &&
      (pair(m) + ' ' + m.name)
        .toLowerCase()
        .replace('/', '')
        .includes(q.trim().toLowerCase().replace('/', '')),
  )
  function pick(m: Market) {
    if (add) toggle(m)
    else choose(m)
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      aria-label="Instrument search"
    >
      <div className="picker">
        <div className="heading">
          {add ? 'Edit watchlist' : 'Find instrument'}
          <button title="Close search" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          <Search />
          <input
            autoFocus
            aria-label="Search instruments"
            placeholder="Search name or symbol"
            value={q}
            onChange={(e) => query(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) pick(results[0])
            }}
          />
        </label>
        <div className="filters">
          {['All', 'Crypto', 'Metals', 'Forex'].map((g) => (
            <button key={g} aria-pressed={group === g} onClick={() => filter(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="results">
          {results.length === 0 && <p>No instruments found</p>}
          {results.map((m) => (
            <button
              key={m.base}
              onClick={() => pick(m)}
              aria-pressed={add ? watch.includes(m.base) : undefined}
            >
              <Coin m={m} />
              {pair(m)}
              <small>{m.name}</small>
              {add && (watch.includes(m.base) ? <Check /> : <Plus />)}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}
function App() {
  const [market, setMarket] = useState(markets[0]!)
  const [frame, select] = useState<Frame>('1h')
  const [watch, setWatch] = useState(defaults)
  const [picker, open] = useState<'find' | 'add' | null>(null)
  const [hidden, hide] = useState(false)
  const [mobile, list] = useState(false)
  const [full, expand] = useState(false)
  const [demo, setDemo] = useState<Demo>()
  const [failed, fail] = useState(false)
  const app = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isPrivate && showSamples) import('./demo').then(setDemo).catch(() => fail(true))
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '/') {
        e.preventDefault()
        open('find')
      }
      if (e.key === 'Escape') {
        expand(false)
        list(false)
      }
    }
    function sync() {
      expand(!!document.fullscreenElement)
    }
    document.addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])
  function fullscreen() {
    expand(!full)
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (!full && document.fullscreenEnabled)
      void app.current?.requestFullscreen().catch(() => expand(true))
  }
  function choose(m: Market) {
    setMarket(m)
    open(null)
    list(false)
  }
  function toggle(m: Market) {
    setWatch((prev) => (prev.includes(m.base) ? prev.filter((s) => s !== m.base) : [...prev, m.base]))
  }
  const data = sample(demo, market)?.[frame]
  const feed = useFeed(market, frame, !showSamples)
  const latest = feed?.bars.at(-1)
  const [quotes, setQuotes] = useState(new Map<string, Quote>())
  const tracked = [...new Set([...watch, market.base])].sort().join(',')
  useEffect(() => {
    if (localSpot) return subscribeQuotes(tracked.split(','), setQuotes)
  }, [tracked])
  const [prices, setPrices] = useState(new Map<string, Price>())
  useEffect(() => {
    if (localMarkets) return watchMarkets(setPrices)
  }, [])
  const metal = localMarkets && market.group === 'Metals'
  const spot = metal ? prices.get(market.base) : undefined
  const ticker = quotes.get(market.base)
  const day = data?.day ?? ticker?.day
  const saved = watch.includes(market.base)
  const fmt = formatter(day?.close ?? 10)
  const positive = day && change(day) >= 0
  const status = metal
    ? !spot
      ? 'Unavailable'
      : spot.stale
        ? 'Stale'
        : 'Spot · 30s'
    : showSamples
      ? 'Simulated data'
      : (feed?.status ?? 'No feed')
  return (
    <div
      ref={app}
      className={
        'app' + (hidden ? ' hidden-list' : '') + (mobile ? ' on-list' : '') + (full ? ' full' : '')
      }
    >
      <header>
        <div className="brand">
          <img src="/logo.svg" alt="" />
          Trade Helper
        </div>
        <button className="search" title="Search instruments" onClick={() => open('find')}>
          <Search />
          <span>Search instruments</span>
          <kbd>/</kbd>
        </button>
        <span className="badge">
          {showSamples && <FlaskConical />}
          {status}
        </span>
        {isPrivate && <SignOut />}
        <button
          className="sidebar"
          title="Toggle watchlist"
          aria-pressed={!hidden}
          onClick={() => hide(!hidden)}
        >
          <PanelRight />
        </button>
      </header>
      {preview && (
        <div className="preview-notice" role="note">
          v0.1.0 preview · All prices are simulated. No live feed or trading.
        </div>
      )}
      <main>
        <article>
          <div className="quote">
            <button className="instrument" title="Change instrument" onClick={() => open('find')}>
              <Coin m={market} />
              <span>
                {pair(market)}
                <small>{market.name}</small>
              </span>
              <ChevronDown />
            </button>
            <button
              className="save"
              title={saved ? 'Remove from watchlist' : 'Add to watchlist'}
              onClick={() => toggle(market)}
            >
              <Star fill={saved ? 'currentColor' : 'none'} />
            </button>
            {day && (
              <>
                <div
                  className="price"
                  title={ticker && 'Binance Spot · ' + new Date(ticker.observedAt).toUTCString()}
                >
                  {fmt(day.close)}
                  <small className={positive ? 'up' : 'down'}>
                    {positive ? <ArrowUpRight /> : <ArrowDownRight />}
                    {pct(change(day))} <em>24h</em>
                  </small>
                </div>
                <div className="metric">
                  <small>24h high</small>
                  {fmt(day.high)}
                </div>
                <div className="metric">
                  <small>24h low</small>
                  {fmt(day.low)}
                </div>
              </>
            )}
            {spot && (
              <div className="price">
                {formatter(spot.price)(spot.price)}
                <small>USD / troy oz</small>
              </div>
            )}
            {latest && !day && <div className="price">{formatter(latest.close)(latest.close)}</div>}
            {full && <span className="badge">{status}</span>}
          </div>
          {metal && (
            <div className="feed-info" role="status">
              <span>
                Gold API · {pair(market)} · {status}
              </span>
              {spot && (
                <time>{new Date(spot.observedAt).toISOString().slice(0, 19).replace('T', ' ')} UTC</time>
              )}
            </div>
          )}
          {feed && (
            <div className="feed-info" role="status">
              <span>
                {feed.source} · {pair(market)} · {feed.status}
                {latest && (latest.closed ? ' · Closed' : ' · Forming')}
              </span>
              {feed.updatedAt !== undefined && (
                <time>{new Date(feed.updatedAt).toISOString().slice(0, 19).replace('T', ' ')} UTC</time>
              )}
              {['Unavailable', 'Disconnected', 'Stale'].includes(feed.status) && (
                <button onClick={feed.retry}>Retry</button>
              )}
            </div>
          )}
          {metal ? (
            <section className="empty metal-panel">
              <Coin m={market} />
              <h2>{market.name} spot price</h2>
              <p>Quotes refresh every 30 seconds. Historical candles are unavailable.</p>
              {spot?.stale && <strong>Last known price · Check the timestamp above</strong>}
            </section>
          ) : showSamples && !demo ? (
            <div className="empty">
              {failed ? (
                <button onClick={() => location.reload()}>Preview failed. Retry</button>
              ) : (
                'Loading simulated data…'
              )}
            </div>
          ) : (
            <Chart
              symbol={pair(market)}
              emptyMessage={feed?.status === 'Connecting' ? 'Loading history…' : feed?.status}
              bars={data?.bars ?? (latest ? feed?.bars : undefined)}
              frame={frame}
              select={select}
              full={full}
              toggleFull={fullscreen}
            />
          )}
          <footer>
            <span>
              <Clock3 />
              {demo ? '15 Jun 2026 · 12:00 UTC' : 'UTC'}
            </span>
            <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">
              TradingView Lightweight Charts™ · Copyright (с) 2025 TradingView, Inc.
            </a>
          </footer>
        </article>
        <aside>
          <div className="heading">
            Watchlist {localSpot && <small>{localMarkets ? 'UTC' : 'Binance · UTC'}</small>}{' '}
            <small>{watch.length}</small>
            <button title="Edit watchlist" onClick={() => open('add')}>
              <Plus />
            </button>
          </div>
          <div className="columns">
            <span>Symbol</span>
            <span>Price</span>
            <span>24h %</span>
          </div>
          <div className="rows">
            {!watch.length && <button onClick={() => open('add')}>Add instruments</button>}
            {['Crypto', 'Metals', 'Forex'].map((g) => {
              const group = watch
                .map((s) => markets.find((m) => m.base === s)!)
                .filter((m) => m.group === g)
              if (!group.length) return null
              return (
                <section key={g}>
                  <h2>
                    {g}
                    {localMarkets &&
                      ' · ' +
                        (g === 'Crypto' ? 'Binance' : g === 'Metals' ? 'Gold API · 30s' : 'Kraken')}
                  </h2>
                  {group.map((m) => {
                    const quote = prices.get(m.base)
                    const live = quotes.get(m.base)
                    const row = summary(demo, m) ?? (live && { day: live.day, spark: undefined })
                    const n = row ? change(row.day) : 0
                    return (
                      <button
                        key={m.base}
                        aria-label={pair(m)}
                        className="row"
                        aria-current={market === m}
                        onClick={() => choose(m)}
                      >
                        <span>
                          <Coin m={m} />
                          {m.base}
                        </span>
                        {quote ? (
                          <>
                            <span className="quote-time">
                              {quote.stale
                                ? 'Stale'
                                : new Date(quote.observedAt).toISOString().slice(11, 19)}
                            </span>
                            <span>{formatter(quote.price)(quote.price)}</span>
                            <span
                              className={
                                quote.percent === undefined ? '' : quote.percent >= 0 ? 'up' : 'down'
                              }
                            >
                              {quote.percent === undefined ? '—' : pct(quote.percent)}
                            </span>
                          </>
                        ) : row ? (
                          <>
                            <span className={n >= 0 ? 'up' : 'down'}>
                              {row.spark ? (
                                <Spark values={row.spark} />
                              ) : (
                                live && (
                                  <time title="Binance Spot · UTC" style={{ fontSize: 10 }}>
                                    {new Date(live.observedAt).toISOString().slice(11, 19)}
                                  </time>
                                )
                              )}
                            </span>
                            <span>{formatter(row.day.close)(row.day.close)}</span>
                            <span className={n >= 0 ? 'up' : 'down'}>{pct(n)}</span>
                          </>
                        ) : (
                          <span className="na">Unavailable</span>
                        )}
                      </button>
                    )
                  })}
                </section>
              )
            })}
          </div>
        </aside>
      </main>
      <nav>
        <button aria-pressed={!mobile} onClick={() => list(false)}>
          <ChartCandlestick />
          Chart
        </button>
        <button onClick={() => open('find')}>
          <Search />
          Search
        </button>
        <button aria-pressed={mobile} onClick={() => list(true)}>
          <List />
          Watchlist
        </button>
      </nav>
      {picker && (
        <Picker
          add={picker === 'add'}
          close={() => open(null)}
          watch={watch}
          choose={choose}
          toggle={toggle}
        />
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  isPrivate ? (
    <PrivateSession>
      <App />
    </PrivateSession>
  ) : (
    <App />
  ),
)
