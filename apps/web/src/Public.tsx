import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Search, RefreshCw, ArrowUpRight, Check } from 'lucide-react'
import { watchMarkets, type Price } from '../../../packages/market-data/quotes'
import { listings, publicMetals } from './publicMarkets'
import './public.css'
import { Calendar } from './Calendar'

function Metals() {
  const [quotes, setQuotes] = useState(new Map<string, Price>())
  useEffect(() => watchMarkets(setQuotes), [])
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
function Chart({ symbol }: { symbol: string }) {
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
      interval: '60',
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'en',
      allow_symbol_change: false,
      hide_side_toolbar: true,
      save_image: false,
      calendar: false,
      backgroundColor: '#10151e',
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
  }, [symbol])
  return (
    <div className="canvas">
      <div ref={ref} className="host" />
      {error && <p role="alert">Chart unavailable. Retry or open TradingView below.</p>}
    </div>
  )
}
function App() {
  const [active, select] = useState(listings[0]!)
  const [category, setCategory] = useState('Crypto')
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
        <Calendar />
      </header>
      <main>
        <aside>
          <Metals />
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
        <article>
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
            <button onClick={() => retry((n) => n + 1)} aria-label="Reload chart" title="Reload chart">
              <RefreshCw size={17} />
            </button>
          </section>
          <Chart key={active.symbol + revision} symbol={active.symbol} />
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
