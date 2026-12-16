import { Widget } from './Widget'
import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { instruments, moveSymbol } from './preferences'
import type { Controls } from './Settings'
import type { Price } from '../../../packages/market-data/quotes'
export function Watchlist({
  prefs,
  update,
  open,
  quotes,
}: Controls & { open: (id: string) => void; quotes: Map<string, Price> }) {
  const [search, find] = useState('')
  const [group, filter] = useState('All')
  const [prices, setPrices] = useState(false)
  const ids = prefs.saved
  const saved = ids.map((id) => instruments.find((m) => m.symbol === id)!)
  const available = instruments.filter(
    (m) =>
      !ids.includes(m.symbol) &&
      (group === 'All' || m.category === group) &&
      (m.name + ' ' + m.label).toLowerCase().includes(search.trim().toLowerCase()),
  )
  const charted = saved.filter((m) => m.category !== 'Metals')
  return (
    <>
      <div className="tabs">
        <button aria-pressed={!prices} onClick={() => setPrices(false)}>
          My list · {ids.length}
        </button>
        <button aria-pressed={prices} onClick={() => setPrices(true)}>
          Prices &amp; changes
        </button>
      </div>
      {prices ? (
        <div>
          <p>
            Indicative quotes. US stocks are delayed. Metal prices are in USD per troy ounce. Metal
            changes are unavailable. Scroll the table sideways for more columns.
          </p>
          {saved
            .filter((m) => m.category === 'Metals')
            .map((m) => (
              <p key={m.symbol}>
                {m.name} ·{' '}
                {quotes.get(m.symbol)?.stale ? 'Stale' : (quotes.get(m.symbol)?.price ?? 'N/A')}
              </p>
            ))}
          {charted.length > 0 ? (
            <Widget
              type="market-quotes"
              config={{
                colorTheme: prefs.theme,
                showSymbolLogo: true,
                symbolsGroups: [
                  {
                    name: 'Watchlist',
                    symbols: charted.map((m) => ({ name: m.symbol, displayName: m.label })),
                  },
                ],
              }}
            />
          ) : (
            <p>Add chart symbols in My list to see their prices.</p>
          )}
        </div>
      ) : (
        <>
          <div className="saved">
            {saved.map((m, i) => (
              <div className="watchRow" key={m.symbol}>
                {m.category === 'Metals' ? (
                  <strong>
                    {m.label} ·{' '}
                    {quotes.get(m.symbol)?.stale ? 'Stale' : (quotes.get(m.symbol)?.price ?? 'N/A')}
                  </strong>
                ) : (
                  <button className="openSaved" onClick={() => open(m.symbol)}>
                    {m.label}
                    <small>{m.name}</small>
                  </button>
                )}
                <button
                  disabled={!i}
                  aria-label={'Move ' + m.label + ' up'}
                  onClick={() => update({ saved: moveSymbol(ids, i, -1) })}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  disabled={i === ids.length - 1}
                  aria-label={'Move ' + m.label + ' down'}
                  onClick={() => update({ saved: moveSymbol(ids, i, 1) })}
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  aria-label={'Remove ' + m.label}
                  onClick={() => update({ saved: ids.filter((id) => id !== m.symbol) })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {!ids.length && <p>Use the star on a chart or add a market below.</p>}
          </div>
          <h3>Add markets</h3>
          <div className="watchFilters">
            <input
              type="search"
              aria-label="Search markets"
              placeholder="Name or ticker"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            <select aria-label="Market category" value={group} onChange={(e) => filter(e.target.value)}>
              {['All', 'Crypto', 'Metals', 'Forex', 'US stocks'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          {available.map((m) => (
            <button
              className="addMarket"
              key={m.symbol}
              onClick={() => update({ saved: [...ids, m.symbol] })}
            >
              <Plus size={16} /> {m.label}
              <small>{m.name}</small>
            </button>
          ))}
          {!available.length && <p>No additional markets match.</p>}
        </>
      )}
    </>
  )
}
