import { Drawings } from './Drawings'
import type { View } from './drawingModel'
import { showSamples } from './providers'
import { useEffect, useRef, useState } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  LineSeries,
  HistogramSeries,
  type IChartApi,
  type Logical,
  type UTCTimestamp,
} from 'lightweight-charts'
import {
  ChartCandlestick,
  ChartLine,
  Grid2X2,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { Indicators, loadIndicators } from './Indicators'
import { ema, emaAt, volumePoint } from '../../../packages/market-data/indicators'
import { digits, formatter, frames, type Frame, type Bar } from './markets'

export function Chart({
  bars,
  symbol,
  emptyMessage,
  frame,
  select,
  full,
  toggleFull,
}: {
  bars?: Bar[]
  symbol: string
  emptyMessage?: string
  frame: Frame
  select: (frame: Frame) => void
  full: boolean
  toggleFull: () => void
}) {
  const [view, setView] = useState<View>()
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<IChartApi | null>(null)
  const [hover, setHover] = useState<number>()
  const apply = useRef<((rows: Bar[]) => void) | undefined>(undefined)
  const present = !!bars?.length
  const [line, setLine] = useState(false)
  const [grid, setGrid] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, retry] = useState(0)
  const [settings, configure] = useState(loadIndicators)
  const [editing, edit] = useState(false)
  const [values, setValues] = useState<Map<number, (number | undefined)[]>>(new Map())
  const withVolume = settings.volume && !!bars?.some((row) => row.volume !== undefined)
  const last = bars?.at(-1)
  const active = (hover === undefined ? undefined : bars?.[hover]) ?? last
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
    let paint = 0
    setView(undefined)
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
        rightPriceScale: {
          borderColor: '#232b36',
          scaleMargins: { top: 0.15, bottom: withVolume ? 0.27 : 0.11 },
        },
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
      const series = line
        ? chart.addSeries(LineSeries, { color: '#53dcba', lineWidth: 2, priceFormat })
        : chart.addSeries(CandlestickSeries, {
            upColor: '#24c69a',
            downColor: '#fa6073',
            borderVisible: false,
            wickUpColor: '#24c69a',
            wickDownColor: '#fa6073',
            priceFormat,
          })
      // Read both scales after the chart finishes each invalidated layout.
      function project() {
        paint = 0
        const { width, height } = chart.paneSize()
        const scale = chart.timeScale()
        const origin = scale.logicalToCoordinate(0 as Logical)
        const second = scale.logicalToCoordinate(1 as Logical)
        const top = series.coordinateToPrice(0),
          bottom = series.coordinateToPrice(height)
        if (
          !width ||
          !height ||
          origin === null ||
          second === null ||
          second <= origin ||
          top === null ||
          bottom === null ||
          top === bottom
        )
          return
        const next = { width, height, origin, step: second - origin, top, bottom }
        setView((old) =>
          old &&
          old.width === width &&
          old.height === height &&
          old.step === next.step &&
          old.origin === origin &&
          old.top === top &&
          old.bottom === bottom
            ? old
            : next,
        )
      }
      series.attachPrimitive({
        updateAllViews() {
          if (!paint) paint = requestAnimationFrame(project)
        },
      })
      const point = (b: Bar) => ({ ...b, time: b.time as UTCTimestamp, value: b.close })
      let previous = bars
      series.setData(bars.map(point))
      const lines = settings.averages
        .filter((a) => a.enabled)
        .map((a) => ({
          period: a.period,
          values: [] as (number | undefined)[],
          series: chart.addSeries(LineSeries, {
            color: a.color,
            lineWidth: a.width,
            priceFormat,
            lastValueVisible: false,
            priceLineVisible: false,
            crosshairMarkerVisible: false,
          }),
        }))
      const histogram = withVolume
        ? chart.addSeries(HistogramSeries, {
            priceScaleId: 'volume',
            priceFormat: { type: 'volume' },
            lastValueVisible: false,
            priceLineVisible: false,
          })
        : undefined
      histogram?.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } })
      const volume = (bar: Bar) => ({ ...volumePoint(bar), time: bar.time as UTCTimestamp })
      function indicators(rows: Bar[], incremental: boolean) {
        const end = rows.length - 1
        for (const item of lines) {
          if (incremental) {
            const value = emaAt(rows, item.period, end, item.values[end - 1])
            item.values[end] = value
            if (value !== undefined) item.series.update({ time: rows[end]!.time as UTCTimestamp, value })
          } else {
            item.values = ema(rows, item.period)
            item.series.setData(
              rows.slice(item.period - 1).map((bar, i) => ({
                time: bar.time as UTCTimestamp,
                value: item.values[i + item.period - 1]!,
              })),
            )
          }
        }
        if (incremental) histogram?.update(volume(rows[end]!))
        else histogram?.setData(rows.map(volume))
        setValues(new Map(lines.map((item) => [item.period, item.values])))
      }
      indicators(bars, false)
      apply.current = (rows) => {
        if (rows === previous) return
        const end = rows.at(-1)!
        // Session updates share old bar objects. A new history window needs full reconciliation.
        const append = rows.length === previous.length + 1 && rows.at(-2) === previous.at(-1)
        const replace =
          rows.length === previous.length &&
          end.time === previous.at(-1)?.time &&
          rows.at(-2) === previous.at(-2) &&
          rows[0]?.time === previous[0]?.time
        if (append || replace) series.update(point(end))
        else {
          series.setData(rows.map(point))
          setHover(undefined)
        }
        indicators(rows, append || replace)
        previous = rows
      }
      chart.subscribeCrosshairMove((e) => setHover(e.logical))
      reset()
    } catch {
      setError(true)
    }
    return () => {
      apply.current = undefined
      api.current?.remove()
      api.current = null
      cancelAnimationFrame(paint)
    }
  }, [symbol, present, line, frame, attempt, settings, withVolume])
  useEffect(() => {
    if (bars?.length) apply.current?.(bars)
  }, [bars])
  useEffect(() => {
    api.current?.applyOptions({ grid: { vertLines: { visible: grid }, horzLines: { visible: grid } } })
  }, [grid, symbol, present, line, frame, attempt, settings, withVolume])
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
      {bars && active && (
        <div className="studies">
          <button onClick={() => edit(true)} title="Indicators">
            <SlidersHorizontal />
            Indicators
          </button>
          <div className="study-values">
            {settings.averages
              .filter((a) => a.enabled)
              .map((a) => {
                const value = values.get(a.period)?.[
                  hover !== undefined && bars[hover] ? hover : bars.length - 1
                ]
                return (
                  <span key={a.period} style={{ color: a.color }}>
                    EMA {a.period}{' '}
                    <b>{value === undefined ? 'Needs ' + a.period + ' bars' : format(value)}</b>
                  </span>
                )
              })}
            {settings.volume && (
              <span>
                Volume{' '}
                <b>
                  {active.volume === undefined
                    ? 'unavailable'
                    : active.volume.toLocaleString('en-US', { maximumSignificantDigits: 9 }) +
                      ' ' +
                      symbol.split('/')[0] +
                      ' traded'}
                </b>
              </span>
            )}
          </div>
        </div>
      )}
      {editing && <Indicators settings={settings} apply={configure} close={() => edit(false)} />}
      <section className="plot" aria-label="Price chart">
        <div ref={host} className="canvas" />
        {error ? (
          <div className="empty">
            Chart could not load <button onClick={() => retry(attempt + 1)}>Retry</button>
          </div>
        ) : active ? (
          <>
            {view && bars && (
              <Drawings
                key={symbol + frame}
                storageKey={'trade-helper.drawings.v1.' + (showSamples ? 'demo.' : 'market.') + symbol}
                view={view}
                bars={bars}
                frame={frame}
              />
            )}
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
          <div className="empty">{emptyMessage ?? 'Market data unavailable. No feed is connected.'}</div>
        )}
      </section>
    </>
  )
}
