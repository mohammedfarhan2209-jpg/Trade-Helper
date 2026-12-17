import { News } from './News'
import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  RefreshCw,
  ArrowUpRight,
  Check,
  Star,
  Settings2,
  Newspaper,
  X,
  ChartCandlestick,
  CalendarDays,
} from 'lucide-react'
import { watchMarkets, type Price } from '../../../packages/market-data/quotes'
import { listings, publicMetals } from './publicMarkets'
import { initialSettings, intervals, prefKey, type Preferences } from './preferences'
import { Settings } from './Settings'
import { Watchlist } from './Watchlist'
import './public.css'
import { Calendar } from './Calendar'
import './workspace.css'

function Metals({ quotes }: { quotes: Map<string, Price> }) {
  return (
    <section aria-label="Spot metals" className="metals">
      {publicMetals.map(({ name, base }) => {
        const q = quotes.get(base)
        return (
          <div key={base}>
            <span className={base}>{base === 'XAU' ? 'Au' : 'Ag'}</span>
            <div>
              <strong>
                {name} <small>{base}/USD</small>
              </strong>
              <b>
                {q
                  ? '$' +
                    q.price.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 3,
                    })
                  : '—'}
              </b>
              <small>
                {q
                  ? (q.stale ? 'Stale · ' : '') +
                    new Date(q.observedAt).toISOString().slice(5, 19).replace('T', ' ') +
                    ' UTC'
                  : 'Quote unavailable'}
              </small>
            </div>
          </div>
        )
      })}
      <p>Gold API · Spot USD per troy ounce · Refreshes every 30s</p>
    </section>
  )
}
function Chart({ symbol, theme, interval }: { symbol: string; theme: string; interval: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const root = ref.current!
    const container = document.createElement('div')
    container.className = 'tradingview-widget-container'
    const widget = document.createElement('div')
    widget.className = 'tradingview-widget-container__widget'
    const script = document.createElement('script')
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'
    script.async = true
    script.textContent = JSON.stringify({
      autosize: true,
      symbol,
      interval,
      timezone: 'Etc/UTC',
      theme,
      style: '1',
      locale: 'en',
      allow_symbol_change: false,
      hide_side_toolbar: true,
      save_image: false,
      calendar: false,
      backgroundColor: theme === 'dark' ? '#10151e' : '#ffffff',
    })
    script.onerror = () => setError(true)
    container.append(widget, script)
    root.append(container)
    const timer = setTimeout(() => {
      if (!container.querySelector('iframe')) setError(true)
    }, 18000)
    return () => {
      clearTimeout(timer)
      container.remove()
    }
  }, [symbol, theme, interval])
  return (
    <div className="canvas">
      <div ref={ref} className="host" />
      {error && <p role="alert">Chart unavailable. Retry or open TradingView below.</p>}
    </div>
  )
}
function App() {
  const [prefs, setPrefs] = useState(initialSettings)
  const [temporary, warn] = useState(false)
  const update = (patch: Partial<Preferences>) => setPrefs((old) => ({ ...old, ...patch }))
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme
    try {
      localStorage.setItem(prefKey, JSON.stringify(prefs))
      warn(false)
    } catch {
      warn(true)
    }
  }, [prefs])
  const active = listings.find((m) => m.symbol === prefs.active)!
  const select = (m: typeof active) => update({ active: m.symbol })
  const [category, setCategory] = useState(active.category)
  const [quotes, setQuotes] = useState(new Map<string, Price>())
  useEffect(() => watchMarkets(setQuotes), [])
  const panel = useRef<HTMLDialogElement>(null)
  const [section, setSection] = useState('')
  const saved = prefs.saved.includes(active.symbol)
  const chartRef = useRef<HTMLElement>(null)
  function focusChart() {
    if (window.innerWidth <= 800) chartRef.current?.scrollIntoView({ block: 'start' })
  }
  function openChart(id: string) {
    const item = listings.find((m) => m.symbol === id)!
    select(item)
    setCategory(item.category)
    search('')
    panel.current?.close()
    focusChart()
  }
  const [query, search] = useState('')
  const [revision, retry] = useState(0)
  const visible = listings.filter((m) =>
    query.trim()
      ? (m.label + ' ' + m.name + ' ' + m.symbol).toLowerCase().includes(query.trim().toLowerCase())
      : m.category === category,
  )
  const stocks = active.category === 'US stocks'
  return (
    <>
      <header>
        <img width="32" src="/logo.svg" alt="" />
        Trade Helper
        <Calendar
          timezone={prefs.zone}
          setZone={(value) => update({ zone: value as Preferences['zone'] })}
        />
        <div className="actions">
          <button className="phoneOnly" onClick={focusChart}>
            <ChartCandlestick size={18} />
            Charts
          </button>
          {(['Watchlist', 'News', 'Settings'] as const).map((name) => {
            const Icon = { Watchlist: Star, News: Newspaper, Settings: Settings2 }[name]
            return (
              <button
                key={name}
                onClick={() => {
                  setSection(name)
                  panel.current?.showModal()
                }}
              >
                <Icon size={18} />
                {name}
              </button>
            )
          })}
          <button
            className="phoneOnly"
            onClick={() => document.querySelector<HTMLButtonElement>('.eventTrigger')?.click()}
          >
            <CalendarDays size={18} />
            Calendar
          </button>
        </div>
      </header>
      <dialog className="sheet" ref={panel} aria-labelledby="panel-title" onClose={() => setSection('')}>
        <div className="sheetTitle">
          <h2 id="panel-title">{section}</h2>
          <button aria-label="Close panel" onClick={() => panel.current?.close()}>
            <X />
          </button>
        </div>
        {temporary && <p role="status">Storage is unavailable. Changes last only in this tab.</p>}
        <div className="sheetContent" key={section}>
          {section === 'News' && <News prefs={prefs} />}
          {section === 'Watchlist' && (
            <Watchlist prefs={prefs} update={update} open={openChart} quotes={quotes} />
          )}
          {section === 'Settings' && <Settings prefs={prefs} update={update} />}
        </div>
      </dialog>
      <main>
        <aside>
          <Metals quotes={quotes} />
          <div className="controls">
            <label>
              <Search size={17} />
              <input
                type="search"
                placeholder="Find a chart"
                aria-label="Find a chart"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <nav>
              {['Crypto', 'Forex', 'US stocks'].map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c && !query.trim()}
                  onClick={() => {
                    setCategory(c)
                    search('')
                    select(listings.find((m) => m.category === c)!)
                  }}
                >
                  {c}
                </button>
              ))}
            </nav>
          </div>
          <div className="list" key={category + query}>
            {visible.map((m) => (
              <button key={m.symbol} aria-pressed={active === m} onClick={() => select(m)}>
                <strong>{m.label}</strong>
                <small>{m.name}</small>
                {active === m && <Check size={15} />}
              </button>
            ))}
            {!visible.length && <p>No matching charts</p>}
          </div>
        </aside>
        <article ref={chartRef}>
          <section className="title">
            <div>
              <h1>
                {active.label} <span>{active.name}</span>
              </h1>
              <p>
                {active.source} ·{' '}
                <em className={stocks ? 'delay' : ''}>
                  {stocks ? 'Delayed prices' : 'Indicative prices'}
                </em>
              </p>
            </div>
            <div className="chartActions">
              <button
                className={saved ? 'starred' : ''}
                aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
                aria-pressed={saved}
                onClick={() =>
                  update({
                    saved: saved
                      ? prefs.saved.filter((id) => id !== active.symbol)
                      : [...prefs.saved, active.symbol],
                  })
                }
              >
                <Star size={17} fill={saved ? 'currentColor' : 'none'} />
              </button>
              <button onClick={() => retry((n) => n + 1)} aria-label="Reload chart" title="Reload chart">
                <RefreshCw size={17} />
              </button>
            </div>
          </section>
          <Chart
            theme={prefs.theme}
            interval={intervals[prefs.interval]}
            key={[active.symbol, revision, prefs.theme, prefs.interval].join()}
            symbol={active.symbol}
          />
          <footer>
            <a
              href={'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(active.symbol)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {active.label} chart by TradingView <ArrowUpRight size={14} />
            </a>
            <span>See chart for timing and market status. Data may be delayed or unavailable.</span>
          </footer>
        </article>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
