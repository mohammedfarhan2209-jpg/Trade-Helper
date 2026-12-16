import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  Pencil,
  MousePointer2,
  MoveUpRight,
  TrendingUp,
  Minus,
  SeparatorVertical,
  Square,
  Circle,
  Triangle,
  ArrowUpRight,
  Type,
  Undo2,
  Redo2,
  Magnet,
  Layers,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import {
  names,
  initial,
  tools,
  single,
  pathFor,
  projection,
  readDrawings,
  revise,
  styleValid,
  type History,
  type Drawing,
  type Tool,
  type Point,
  type View,
  type Style,
} from './drawingModel'
import type { Bar, Frame } from './markets'

const icons = {
  trend: TrendingUp,
  ray: MoveUpRight,
  horizontal: Minus,
  vertical: SeparatorVertical,
  box: Square,
  oval: Circle,
  triangle: Triangle,
  arrow: ArrowUpRight,
  text: Type,
}
const groups: Tool[][] = [
  ['trend', 'ray', 'horizontal', 'vertical'],
  ['box', 'oval', 'triangle'],
  ['arrow', 'text'],
]
const memory = new Map<string, { current: History; blocked: boolean }>()
const prefsKey = 'trade-helper.tools.v1'
type Prefs = { style: Style; magnet: boolean; favorites: Tool[] }
function preferences(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(prefsKey) ?? 'null')
    if (
      p &&
      styleValid(p.style) &&
      typeof p.magnet === 'boolean' &&
      Array.isArray(p.favorites) &&
      p.favorites.every((t: Tool) => tools.includes(t))
    )
      return p
  } catch {
    /* storage can be unavailable */
  }
  return { style: initial, magnet: false, favorites: [] }
}
function load(key: string) {
  const current = memory.get(key)
  if (current) return current
  try {
    return {
      current: { rows: readDrawings(localStorage.getItem(key)), past: [], future: [] },
      blocked: false,
    }
  } catch {
    return { current: { rows: [], past: [], future: [] }, blocked: true }
  }
}
type Drag = {
  pointer: number
  start: Point
  original: Drawing
  mode: 'new' | 'move' | 'a' | 'b'
  second: boolean
}
export function Drawings({
  bars,
  frame,
  view,
  storageKey,
}: {
  bars: Bar[]
  frame: Frame
  view: View
  storageKey: string
}) {
  const [loaded] = useState(() => load(storageKey))
  const [history, setHistory] = useState<History>(loaded.current)
  const [warning, warn] = useState(loaded.blocked)
  const [prefs, setPrefs] = useState(preferences)
  const [expanded, expand] = useState(false)
  const [tool, pick] = useState<Tool>()
  const [id, select] = useState<string>()
  const [draft, preview] = useState<Drawing>()
  const [panel, setPanel] = useState<'objects' | 'style' | 'clear' | 'text'>()
  const [editing, edit] = useState<Drawing>()
  const [collapsed, collapse] = useState<number[]>([])
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<Drag>(null)
  const { rows } = history
  const selected = rows.find((d) => d.id === id)
  const { screen, anchor, width, height } = projection(view, bars, frame)
  function changePrefs(p: Prefs) {
    setPrefs(p)
    try {
      localStorage.setItem(prefsKey, JSON.stringify(p))
    } catch {
      warn(true)
    }
  }
  function change(next: Drawing[] | 'undo' | 'redo', selection?: string) {
    const value = revise(history, next)
    setHistory(value)
    memory.set(storageKey, { current: value, blocked: loaded.blocked })
    select(selection)
    preview(undefined)
    pick(undefined)
    if (!loaded.blocked)
      try {
        localStorage.setItem(storageKey, JSON.stringify(value.rows))
      } catch {
        warn(true)
      }
  }
  function replace(d: Drawing) {
    change(
      rows.map((r) => (r.id === d.id ? d : r)),
      d.id,
    )
  }
  function remove(d: Drawing) {
    if (!d.locked) change(rows.filter((r) => r.id !== d.id))
  }
  function cancel() {
    drag.current = null
    preview(undefined)
    pick(undefined)
    select(undefined)
  }
  useEffect(() => {
    if (panel) dialog.current?.showModal()
  }, [panel])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement) return
      if (e.key === 'Escape' && (draft || tool || selected)) {
        e.stopImmediatePropagation()
        cancel()
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !selected.locked) {
        e.preventDefault()
        remove(selected)
      }
      if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        change(e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo')
      }
    }
    document.addEventListener('keydown', key, true)
    return () => document.removeEventListener('keydown', key, true)
  })
  function choose(t?: Tool) {
    cancel()
    pick(t)
  }
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(width, e.clientX - bounds.left)),
      y: Math.max(0, Math.min(height, e.clientY - bounds.top)),
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || drag.current || !e.isPrimary) return
    const start = pointer(e)
    let original: Drawing
    let mode: Drag['mode'] = 'new'
    if (tool) {
      const a = anchor(start, prefs.magnet)
      original = draft ?? {
        ...prefs.style,
        id: crypto.randomUUID(),
        tool,
        a,
        b: a,
        label: '',
        hidden: false,
        locked: false,
      }
    } else {
      const target = e.target as SVGElement
      const match = rows.find((r) => r.id === target.closest('g')?.dataset.id)
      if (!match) return
      select(match.id)
      if (match.locked) return
      original = match
      mode = target.dataset.handle === 'a' ? 'a' : target.dataset.handle === 'b' ? 'b' : 'move'
    }
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { pointer: e.pointerId, start, original, mode, second: !!draft }
    preview(original)
  }
  function moved(event: PointerEvent<SVGSVGElement>, action: Drag) {
    const p = pointer(event),
      { original: d, start, mode } = action
    const end = anchor(p, prefs.magnet)
    if (mode === 'new') return single(d.tool) ? { ...d, a: end, b: end } : { ...d, b: end }
    if (mode === 'move') {
      const from = anchor(start)
      const to = anchor(p)
      const shift = (a: Drawing['a']) => ({
        time: a.time + (to.time - from.time),
        price: a.price + (to.price - from.price),
      })
      return { ...d, a: shift(d.a), b: shift(d.b) }
    }
    return { ...d, [mode]: end }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const action = drag.current
    if (action?.pointer === e.pointerId) preview(moved(e, action))
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const action = drag.current
    if (!action || action.pointer !== e.pointerId) return
    drag.current = null
    const d = moved(e, action)
    const p = pointer(e)
    const small = Math.hypot(action.start.x - p.x, action.start.y - p.y) < 4
    if (action.mode !== 'new') {
      preview(undefined)
      if (!small) replace(d)
      return
    }
    if (
      !single(d.tool) &&
      ((small && !action.second) || (d.a.time === d.b.time && d.a.price === d.b.price))
    ) {
      preview(action.original)
      return
    }
    if (d.tool === 'text') {
      edit(d)
      setPanel('text')
      preview(undefined)
      pick(undefined)
      return
    }
    change([...rows, d], d.id)
  }
  function duplicate(d: Drawing) {
    const offset = (p: Drawing['a']) => {
      const v = screen(p)
      return anchor({ x: v.x + 14, y: v.y + 14 })
    }
    const copy = { ...d, id: crypto.randomUUID(), a: offset(d.a), b: offset(d.b), locked: false }
    change([...rows, copy], copy.id)
  }
  function favorite(t: Tool) {
    const list = prefs.favorites
    changePrefs({ ...prefs, favorites: list.includes(t) ? list.filter((v) => v !== t) : [...list, t] })
  }
  function toolButton(t: Tool) {
    const Icon = icons[t]
    return (
      <button
        key={t}
        title={names[t]}
        aria-pressed={t === tool}
        onClick={() => choose(tool === t ? undefined : t)}
      >
        <Icon />
      </button>
    )
  }
  function stylePanel(d?: Drawing) {
    edit(d)
    setPanel('style')
  }
  const visible = draft ? [...rows.filter((r) => r.id !== draft.id), draft] : rows
  return (
    <>
      <svg
        className={'drawing-layer' + (tool ? ' drawing-active' : '')}
        style={{ width, height }}
        aria-label="Chart drawings"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={(e) => {
          if (drag.current?.pointer === e.pointerId) cancel()
        }}
      >
        {visible
          .filter((d) => !d.hidden)
          .map((d) => {
            const a = screen(d.a),
              b = screen(d.b)
            const path = pathFor(d.tool, a, b, width, height)
            const shape = ['box', 'oval', 'triangle'].includes(d.tool)
            return (
              <g key={d.id} data-id={d.id} data-tool={d.tool} opacity={d.opacity / 100}>
                {d.tool === 'text' ? (
                  <text
                    className="drawing-hit"
                    x={a.x}
                    y={a.y}
                    fill={d.color}
                    fontSize={12 + d.width * 2}
                    fontWeight="600"
                  >
                    {d.label}
                  </text>
                ) : (
                  <>
                    <path
                      d={path}
                      stroke={d.color}
                      strokeWidth={d.width}
                      strokeDasharray={
                        d.dash === 'dashed' ? '9 6' : d.dash === 'dotted' ? '2 5' : undefined
                      }
                      strokeLinecap="round"
                      fill={shape ? d.color : 'none'}
                      fillOpacity=".12"
                    />
                    <path
                      className="drawing-hit"
                      d={path}
                      stroke="transparent"
                      strokeWidth="16"
                      fill={shape ? 'transparent' : 'none'}
                    />
                  </>
                )}
                {(d.id === id || d.id === draft?.id) &&
                  !d.locked &&
                  (single(d.tool) ? (['a'] as const) : (['a', 'b'] as const)).map((k) => {
                    const c = k === 'a' ? a : b
                    if (d.tool === 'horizontal') c.x = Math.max(16, Math.min(width - 16, c.x))
                    if (d.tool === 'vertical') c.y = Math.max(16, Math.min(height - 16, c.y))
                    return (
                      <circle
                        key={k}
                        className="drawing-hit"
                        data-handle={k}
                        cx={c.x}
                        cy={c.y}
                        r="5"
                        stroke={d.color}
                        fill="#10232c"
                        strokeWidth="2"
                      />
                    )
                  })}
              </g>
            )
          })}
      </svg>
      <div className="draw-rail">
        <button
          title="Drawing tools"
          aria-expanded={expanded}
          aria-pressed={expanded}
          onClick={() => {
            cancel()
            expand(!expanded)
          }}
        >
          <Pencil />
        </button>
        {expanded && (
          <>
            <button title="Select and pan" aria-pressed={!tool} onClick={() => choose()}>
              <MousePointer2 />
            </button>
            {prefs.favorites.map(toolButton)}
            {groups.map((group, i) => (
              <div className="draw-group" key={i}>
                <button
                  className="draw-fold"
                  title={['Lines and levels', 'Shapes', 'Annotations'][i]}
                  aria-expanded={!collapsed.includes(i)}
                  onClick={() =>
                    collapse(
                      collapsed.includes(i) ? collapsed.filter((v) => v !== i) : [...collapsed, i],
                    )
                  }
                >
                  {collapsed.includes(i) ? '+' : '−'}
                </button>
                {!collapsed.includes(i) &&
                  group.filter((t) => !prefs.favorites.includes(t)).map(toolButton)}
              </div>
            ))}
            <button
              title="Snap to OHLC"
              aria-pressed={prefs.magnet}
              onClick={() => changePrefs({ ...prefs, magnet: !prefs.magnet })}
            >
              <Magnet />
            </button>
            <button title="Drawing defaults" onClick={() => stylePanel()}>
              <SlidersHorizontal />
            </button>
          </>
        )}
      </div>
      {expanded && (
        <div className="draw-history">
          <button title="Undo drawing" disabled={!history.past.length} onClick={() => change('undo')}>
            <Undo2 />
          </button>
          <button title="Redo drawing" disabled={!history.future.length} onClick={() => change('redo')}>
            <Redo2 />
          </button>
          <button
            title="Manage drawings"
            onClick={() => {
              cancel()
              setPanel('objects')
            }}
          >
            <Layers />
          </button>
        </div>
      )}
      {warning && <small className="storage-warning">Drawing storage unavailable · session only</small>}
      {tool && (
        <div className="draw-selection">
          <span>
            {names[tool]} · {single(tool) ? 'Tap to place' : draft ? 'Tap end' : 'Drag or tap twice'}
          </span>
          <button title="Cancel drawing" onClick={cancel}>
            <X />
          </button>
        </div>
      )}
      {selected && !selected.hidden && (
        <div className="draw-selection">
          <button title="Edit drawing" disabled={selected.locked} onClick={() => stylePanel(selected)}>
            <SlidersHorizontal />
          </button>
          <button title="Duplicate drawing" onClick={() => duplicate(selected)}>
            <Copy />
          </button>
          <button
            title={selected.locked ? 'Unlock drawing' : 'Lock drawing'}
            onClick={() => replace({ ...selected, locked: !selected.locked })}
          >
            {selected.locked ? <Unlock /> : <Lock />}
          </button>
          <button title="Delete drawing" disabled={selected.locked} onClick={() => remove(selected)}>
            <Trash2 />
          </button>
          <button title="Deselect drawing" onClick={cancel}>
            <X />
          </button>
        </div>
      )}
      {panel && (
        <dialog className="drawing-dialog" ref={dialog} onCancel={() => setPanel(undefined)}>
          <div className="draw-heading">
            <h2>
              {panel === 'objects'
                ? 'Drawings'
                : panel === 'clear'
                  ? 'Clear drawings?'
                  : editing
                    ? names[editing.tool]
                    : 'Drawing defaults'}
            </h2>
            <button title="Close drawing panel" onClick={() => setPanel(undefined)}>
              <X />
            </button>
          </div>
          {panel === 'objects' ? (
            <>
              {!rows.length && <p>No drawings on this instrument.</p>}
              {rows.map((d) => (
                <div key={d.id} className="draw-item">
                  <button
                    disabled={d.hidden}
                    onClick={() => {
                      select(d.id)
                      setPanel(undefined)
                    }}
                  >
                    <i style={{ background: d.color }} />
                    {d.label || names[d.tool]}
                  </button>
                  <button
                    title={d.hidden ? 'Show' : 'Hide'}
                    onClick={() => replace({ ...d, hidden: !d.hidden })}
                  >
                    {d.hidden ? <EyeOff /> : <Eye />}
                  </button>
                  <button
                    title={d.locked ? 'Unlock' : 'Lock'}
                    onClick={() => replace({ ...d, locked: !d.locked })}
                  >
                    {d.locked ? <Lock /> : <Unlock />}
                  </button>
                  <button title="Remove" disabled={d.locked} onClick={() => remove(d)}>
                    <Trash2 />
                  </button>
                </div>
              ))}
              <button disabled={!rows.some((d) => !d.locked)} onClick={() => setPanel('clear')}>
                Clear unlocked drawings
              </button>
            </>
          ) : panel === 'clear' ? (
            <>
              <p>Remove all unlocked drawings for this instrument? You can undo this change.</p>
              <button
                onClick={() => {
                  change(rows.filter((d) => d.locked))
                  setPanel(undefined)
                }}
              >
                Confirm clear
              </button>
            </>
          ) : (
            <StyleForm
              value={editing ?? prefs.style}
              text={editing?.tool === 'text' ? editing.label : undefined}
              save={(style, label) => {
                if (editing) {
                  const d = { ...editing, ...style, label }
                  if (panel === 'text') change([...rows, d], d.id)
                  else replace(d)
                } else changePrefs({ ...prefs, style })
                setPanel(undefined)
              }}
            />
          )}
          {panel === 'style' && !editing && (
            <>
              <h3>Favorite tools</h3>
              <div className="draw-favorites">
                {tools.map((t) => (
                  <button key={t} aria-pressed={prefs.favorites.includes(t)} onClick={() => favorite(t)}>
                    <Star />
                    {names[t]}
                  </button>
                ))}
              </div>
            </>
          )}
        </dialog>
      )}
    </>
  )
}
function StyleForm({
  value,
  text,
  save,
}: {
  value: Style
  text?: string
  save: (style: Style, label: string) => void
}) {
  const [s, set] = useState(value)
  const [label, write] = useState(text ?? '')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save({ color: s.color, width: s.width, dash: s.dash, opacity: s.opacity }, label.trim())
      }}
    >
      {text !== undefined && (
        <label>
          Text
          <input
            autoFocus
            required
            maxLength={120}
            value={label}
            onChange={(e) => write(e.target.value)}
          />
        </label>
      )}
      <label>
        Color
        <input type="color" value={s.color} onChange={(e) => set({ ...s, color: e.target.value })} />
      </label>
      <label>
        {text === undefined ? 'Thickness' : 'Text size'}
        <select value={s.width} onChange={(e) => set({ ...s, width: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <option value={n} key={n}>
              {text === undefined ? n : 12 + n * 2} px
            </option>
          ))}
        </select>
      </label>
      {text === undefined && (
        <label>
          Line style
          <select value={s.dash} onChange={(e) => set({ ...s, dash: e.target.value as Style['dash'] })}>
            {['solid', 'dashed', 'dotted'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Opacity {s.opacity}%
        <input
          type="range"
          min="10"
          max="100"
          value={s.opacity}
          onChange={(e) => set({ ...s, opacity: Number(e.target.value) })}
        />
      </label>
      <button type="submit" disabled={text !== undefined && !label.trim()}>
        Save drawing
      </button>
    </form>
  )
}
