import { useEffect, useRef, useState } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  LineSeries,
  type IChartApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import {
  ChartCandlestick,
  ChartLine,
  Grid2X2,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { digits, formatter, frames, type Frame, type Bar } from './markets'

export function Chart({
  bars,
  frame,
  select,
  full,
  toggleFull,
}: {
  bars?: Bar[]
  frame: Frame
  select: (frame: Frame) => void
  full: boolean
  toggleFull: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<IChartApi | null>(null)
  const [hover, setHover] = useState<Bar>()
  const [line, setLine] = useState(false)
  const [grid, setGrid] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, retry] = useState(0)
  const last = bars?.at(-1)
  const active = hover ?? last
  const format = formatter(last?.close ?? 10)
  function reset() {
    const chart = api.current
    if (!chart || !bars) return
    chart.priceScale('right').applyOptions({ autoScale: true })
    const count = Math.min(bars.length, Math.max(33, Math.round(chart.timeScale().width() / 9)))
    chart
      .timeScale()
      .setVisibleLogicalRange({ from: bars.length - count, to: bars.length + Math.round(count * 0.065) })
  }
  function zoom(factor: number) {
    const scale = api.current?.timeScale()
    const range = scale?.getVisibleLogicalRange()
    if (scale && range)
      scale.setVisibleLogicalRange({ from: range.to - (range.to - range.from) * factor, to: range.to })
  }
  useEffect(() => {
    setHover(undefined)
    setError(false)
    if (!host.current || !bars || !last) return
    try {
      const precision = digits(last.close)
      const chart = createChart(host.current, {
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: '#0c1016' },
          textColor: '#8996a9',
          fontSize: 12,
          fontFamily: 'Arial, sans-serif',
        },
        grid: { vertLines: { color: '#1a212b' }, horzLines: { color: '#1a212b' } },
        rightPriceScale: { borderColor: '#232b36', scaleMargins: { top: 0.15, bottom: 0.11 } },
        timeScale: {
          timeVisible: ['1m', '5m', '15m', '1h', '4h'].includes(frame),
          borderColor: '#232b36',
          minBarSpacing: 1,
        },
        crosshair: { mode: CrosshairMode.Normal },
        localization: { locale: 'en-US', priceFormatter: formatter(last.close) },
      })
      api.current = chart
      const priceFormat = { type: 'price' as const, precision, minMove: 10 ** -precision }
      const data = bars.map((b) => ({ ...b, time: b.time as UTCTimestamp, value: b.close }))
      if (line)
        chart.addSeries(LineSeries, { color: '#53dcba', lineWidth: 2, priceFormat }).setData(data)
      else
        chart
          .addSeries(CandlestickSeries, {
            upColor: '#24c69a',
            downColor: '#fa6073',
            borderVisible: false,
            wickUpColor: '#24c69a',
            wickDownColor: '#fa6073',
            priceFormat,
          })
          .setData(data)
      chart.subscribeCrosshairMove((e) =>
        setHover(e.logical === undefined ? undefined : bars[e.logical]),
      )
      reset()
    } catch {
      setError(true)
    }
    return () => {
      api.current?.remove()
      api.current = null
    }
  }, [bars, line, frame, attempt])
  useEffect(() => {
    api.current?.applyOptions({ grid: { vertLines: { visible: grid }, horzLines: { visible: grid } } })
  }, [grid, bars, line, attempt])
  return (
    <>
      {bars && (
        <div className="toolbar">
          <div className="frames" aria-label="Timeframe">
            {frames.map((f) => (
              <button key={f} aria-pressed={frame === f} onClick={() => select(f)}>
                {f}
              </button>
            ))}
          </div>
          <div className="display">
            <button title="Candlesticks" aria-pressed={!line} onClick={() => setLine(false)}>
              <ChartCandlestick />
            </button>
            <button title="Line chart" aria-pressed={line} onClick={() => setLine(true)}>
              <ChartLine />
            </button>
          </div>
          <div className="actions">
            <button title="Toggle grid" aria-pressed={grid} onClick={() => setGrid(!grid)}>
              <Grid2X2 />
            </button>
            <button title="Reset view" disabled={!bars} onClick={reset}>
              <RotateCcw />
            </button>
            <button title={full ? 'Exit full screen' : 'Full screen'} onClick={toggleFull}>
              {full ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
      )}
      <section className="plot" aria-label="Price chart">
        <div ref={host} className="canvas" />
        {error ? (
          <div className="empty">
            Chart could not load <button onClick={() => retry(attempt + 1)}>Retry</button>
          </div>
        ) : active ? (
          <>
            <div className={'ohlc ' + (active.close >= active.open ? 'up' : 'down')}>
              {(['open', 'high', 'low', 'close'] as const).map((k) => (
                <span key={k}>
                  <em>{k[0]!.toUpperCase()}</em> {format(active[k])}
                </span>
              ))}
            </div>
            <div className="zoom">
              <button title="Zoom out" onClick={() => zoom(1.3)}>
                <Minus />
              </button>
              <button title="Zoom in" onClick={() => zoom(0.76)}>
                <Plus />
              </button>
            </div>
          </>
        ) : (
          <div className="empty">Market data unavailable. No feed is connected.</div>
        )}
      </section>
    </>
  )
}
