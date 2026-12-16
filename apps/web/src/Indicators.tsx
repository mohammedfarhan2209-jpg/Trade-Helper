import { useEffect, useRef, useState } from 'react'
import { X, Trash2, Plus } from 'lucide-react'
import {
  defaults,
  parseSettings,
  validPeriod,
  type Settings,
  type Average,
} from '../../../packages/market-data/indicators'

const key = 'trade-helper.indicators.v1'
export function loadIndicators() {
  try {
    return parseSettings(localStorage.getItem(key))
  } catch {
    return defaults
  }
}
export function Indicators({
  settings,
  apply,
  close,
}: {
  settings: Settings
  apply: (v: Settings) => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, set] = useState(settings)
  const [input, edit] = useState('')
  const [error, warn] = useState('')
  const rows = draft.averages
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  function update(period: number, patch: Partial<Average>) {
    set({ ...draft, averages: rows.map((row) => (row.period === period ? { ...row, ...patch } : row)) })
  }
  function add() {
    const period = Number(input)
    if (!validPeriod(period)) return warn('Choose a whole number from 1 to 1,000.')
    if (rows.some((row) => row.period === period)) return warn('This period is already listed.')
    if (rows.length >= 12) return warn('Remove a line to add another. The limit is 12.')
    set({ ...draft, averages: [...rows, { period, width: 2, enabled: true, color: '#70e0de' }] })
    edit('')
    warn('')
  }
  function save() {
    apply(draft)
    try {
      localStorage.setItem(key, JSON.stringify(draft))
      close()
    } catch {
      warn('Settings applied for this chart. Browser storage is unavailable.')
    }
  }
  return (
    <dialog className="indicators" ref={dialog} onCancel={close} aria-label="Indicators">
      <div className="indicator-title">
        <h2>Indicators</h2>
        <button title="Close indicators" onClick={close}>
          <X />
        </button>
      </div>
      <p>Exponential moving averages · Closing price</p>
      {rows.map((a) => (
        <div className="indicator-row" key={a.period}>
          <label>
            <input
              type="checkbox"
              checked={a.enabled}
              onChange={(e) => update(a.period, { enabled: e.target.checked })}
            />{' '}
            EMA {a.period}
          </label>
          <input
            type="color"
            aria-label={'EMA ' + a.period + ' color'}
            value={a.color}
            onChange={(e) => update(a.period, { color: e.target.value })}
          />
          <select
            aria-label={'EMA ' + a.period + ' thickness'}
            value={a.width}
            onChange={(e) => update(a.period, { width: Number(e.target.value) as Average['width'] })}
          >
            {[1, 2, 3, 4].map((w) => (
              <option key={w} value={w}>
                {w} px
              </option>
            ))}
          </select>
          <button
            title={'Remove EMA ' + a.period}
            onClick={() => set({ ...draft, averages: rows.filter((row) => row.period !== a.period) })}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
        className="indicator-add"
      >
        <input
          aria-label="Custom period"
          placeholder="Period (1–1000)"
          type="number"
          min="1"
          max="1000"
          value={input}
          onChange={(e) => {
            edit(e.target.value)
            warn('')
          }}
        />
        <button type="submit">
          <Plus />
          Add EMA
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <label className="volume-option">
        <input
          type="checkbox"
          checked={draft.volume}
          onChange={(e) => set({ ...draft, volume: e.target.checked })}
        />{' '}
        Traded volume
      </label>
      <p>Settings stay in this browser. Short histories may need more candles before a line appears.</p>
      <div className="indicator-buttons">
        <button
          onClick={() => {
            set(defaults)
            warn('')
            edit('')
          }}
        >
          Reset defaults
        </button>
        <button onClick={save}>Save settings</button>
      </div>
    </dialog>
  )
}
