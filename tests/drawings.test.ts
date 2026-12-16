import { expect, test } from 'vitest'
import { projection, revise, readDrawings, initial, type Drawing } from '../apps/web/src/drawingModel'
import { intervals, nextUtcOpen } from '../packages/market-data'
const view = { width: 800, height: 400, top: 120, bottom: 80, origin: -200, step: 10 }
const start = Date.UTC(2024, 0, 1) / 1000
const bar = { time: start, open: 100, close: 105, low: 92, high: 110 }
test('all timeframes round trip fractional UTC anchors after pan, zoom and resize', () => {
  for (const frame of intervals) {
    const b = [bar, { ...bar, time: nextUtcOpen(frame, start) }]
    const before = projection(view, b, frame)
    const after = projection({ ...view, origin: 10, step: 43, height: 731 }, b, frame)
    for (const x of [-211, -192, -181, 333]) {
      const point = before.anchor({ x, y: 154 })
      const back = after.anchor(after.screen(point))
      expect(back.time).toBeCloseTo(point.time, 4)
      expect(back.price).toBeCloseTo(point.price, 7)
    }
  }
})
test('magnet chooses nearest candle and OHLC', () => {
  expect(projection(view, [bar], '1h').anchor({ x: -199, y: 144 }, true)).toEqual({
    time: start,
    price: 105,
  })
})
test('undo and redo are bounded and a new edit clears redo', () => {
  const row: Drawing = {
    ...initial,
    tool: 'trend',
    label: '',
    id: 'a',
    a: { time: start, price: 105 },
    b: { time: start + 60, price: 100 },
    locked: false,
    hidden: false,
  }
  const edited = revise({ past: [], future: [], rows: [] }, [row])
  const undone = revise(edited, 'undo')
  expect(undone.rows).toEqual([])
  expect(revise(undone, 'redo').rows).toEqual([row])
  expect(revise(undone, [row]).future).toEqual([])
  expect(readDrawings(JSON.stringify([row]))).toEqual([row])
  expect(() => readDrawings(JSON.stringify([{ ...row, color: 'url(bad)' }]))).toThrow()
  expect(() => readDrawings(JSON.stringify([row, row]))).toThrow()
})
