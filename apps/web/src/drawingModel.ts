import type { Bar, Frame } from './markets'
import { nextUtcOpen } from '../../../packages/market-data'

export const names = {
  trend: 'Trendline',
  ray: 'Ray',
  horizontal: 'Horizontal level',
  vertical: 'Vertical level',
  box: 'Rectangle',
  oval: 'Ellipse',
  triangle: 'Triangle',
  arrow: 'Arrow',
  text: 'Text',
}
export type Tool = keyof typeof names
export const tools = Object.keys(names) as Tool[]
export type Anchor = { time: number; price: number }
export type Point = { x: number; y: number }
export type Style = {
  color: string
  width: number
  opacity: number
  dash: 'solid' | 'dashed' | 'dotted'
}
export type Drawing = Style & {
  id: string
  tool: Tool
  a: Anchor
  b: Anchor
  label: string
  locked: boolean
  hidden: boolean
}
export const single = (tool: Tool) => tool === 'horizontal' || tool === 'vertical' || tool === 'text'
export const initial: Style = { color: '#54e4bf', width: 2, opacity: 100, dash: 'solid' }
export type View = {
  width: number
  height: number
  origin: number
  step: number
  top: number
  bottom: number
}

// Fractional candle positions let a short interval retain its UTC anchors on longer frames.
export function projection(view: View, bars: Bar[], frame: Frame) {
  const { width, height, origin, step, top, bottom } = view
  const start = bars[0]!.time
  const last = bars.length - 1
  function open(index: number) {
    if (bars[index]) return bars[index].time
    if (frame === '1M') {
      const d = new Date(start * 1000)
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + index, 1) / 1000
    }
    return start + index * (nextUtcOpen(frame, start) - start)
  }
  function logical(time: number) {
    if (frame === '1M') {
      const d = new Date(time * 1000),
        first = new Date(start * 1000)
      const i =
        12 * (d.getUTCFullYear() - first.getUTCFullYear()) + d.getUTCMonth() - first.getUTCMonth()
      return i + (time - open(i)) / (open(i + 1) - open(i))
    }
    return (time - start) / (nextUtcOpen(frame, start) - start)
  }
  function screen(p: Anchor): Point {
    return { x: origin + logical(p.time) * step, y: (height * (top - p.price)) / (top - bottom) }
  }
  function anchor(p: Point, snap = false): Anchor {
    const index = (p.x - origin) / step
    const i = Math.floor(index)
    const price = top + ((bottom - top) * p.y) / height
    if (snap) {
      const near = Math.max(0, Math.min(last, Math.round(index)))
      const b = bars[near]!
      const closest = [b.open, b.high, b.low, b.close].reduce((a, v) =>
        Math.abs(v - price) < Math.abs(a - price) ? v : a,
      )
      return { time: b.time, price: closest }
    }
    return { time: open(i) + (open(i + 1) - open(i)) * (index - i), price }
  }
  return { screen, anchor, width, height }
}

export function styleValid(s: Style) {
  return (
    s &&
    typeof s.color === 'string' &&
    /^#[a-f\d]{6}$/i.test(s.color) &&
    [1, 2, 3, 4, 5].includes(s.width) &&
    Number.isInteger(s.opacity) &&
    s.opacity >= 10 &&
    s.opacity <= 100 &&
    ['solid', 'dashed', 'dotted'].includes(s.dash)
  )
}
export function readDrawings(raw: string | null): Drawing[] {
  const rows = JSON.parse(raw ?? '[]')
  const anchor = (a: Anchor) =>
    a && Number.isFinite(a.time) && Math.abs(a.time) < 1e11 && Number.isFinite(a.price)
  if (
    !Array.isArray(rows) ||
    !rows.every(
      (d) =>
        styleValid(d) &&
        tools.includes(d.tool) &&
        typeof d.id === 'string' &&
        anchor(d.a) &&
        anchor(d.b) &&
        typeof d.locked === 'boolean' &&
        typeof d.hidden === 'boolean' &&
        typeof d.label === 'string' &&
        d.label.length <= 120,
    ) ||
    new Set(rows.map((d) => d.id)).size !== rows.length
  )
    throw Error('Invalid drawing data')
  return rows
}

export type History = { past: Drawing[][]; rows: Drawing[]; future: Drawing[][] }
export function revise(state: History, next: Drawing[] | 'undo' | 'redo'): History {
  const { past, rows, future } = state
  if (next === 'undo')
    return past.length
      ? { past: past.slice(0, -1), rows: past.at(-1)!, future: [rows, ...future] }
      : state
  if (next === 'redo')
    return future.length ? { past: [...past, rows], rows: future[0]!, future: future.slice(1) } : state
  return { past: [...past.slice(-49), rows], rows: next, future: [] }
}

export function pathFor(tool: Tool, a: Point, b: Point, width: number, height: number) {
  const { x, y } = a,
    dx = b.x - x,
    dy = b.y - y
  const start = 'M' + x + ' ' + y
  if (tool === 'horizontal') return 'M0 ' + y + ' H' + width
  if (tool === 'vertical') return 'M' + x + ' 0 V' + height
  if (tool === 'box') return start + ' H' + b.x + ' V' + b.y + ' H' + x + ' Z'
  if (tool === 'triangle') return 'M' + (x + dx / 2) + ' ' + y + ' L' + b.x + ' ' + b.y + ' H' + x + ' Z'
  if (tool === 'oval') {
    const r = Math.abs(dx / 2) + ' ' + Math.abs(dy / 2)
    return (
      'M' + x + ' ' + (y + dy / 2) + ' a' + r + ' 0 1 0 ' + dx + ' 0 a' + r + ' 0 1 0 ' + -dx + ' 0 Z'
    )
  }
  if (tool === 'ray') {
    const k = 1 + (Math.abs(x) + Math.abs(y) + width + height) / Math.max(0.001, Math.hypot(dx, dy))
    return start + ' l' + dx * k + ' ' + dy * k
  }
  const line = start + ' L' + b.x + ' ' + b.y
  if (tool !== 'arrow') return line
  const angle = Math.atan2(dy, dx)
  const wing = (offset: number) =>
    b.x - 13 * Math.cos(angle + offset) + ' ' + (b.y - 13 * Math.sin(angle + offset))
  return line + ' M' + wing(0.48) + ' L' + b.x + ' ' + b.y + ' L' + wing(-0.48)
}
