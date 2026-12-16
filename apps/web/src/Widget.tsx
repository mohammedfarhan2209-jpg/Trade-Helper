import { useEffect, useRef, useState } from 'react'
export function Widget({
  type,
  config,
}: {
  type: 'timeline' | 'market-quotes'
  config: Record<string, unknown>
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, fail] = useState(false)
  const options = JSON.stringify({ width: '100%', height: '100%', locale: 'en', ...config })
  useEffect(() => {
    const container = document.createElement('div')
    container.className = 'tradingview-widget-container'
    const widget = document.createElement('div')
    widget.className = 'tradingview-widget-container__widget'
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-' + type + '.js'
    script.textContent = options
    script.onerror = () => fail(true)
    container.append(widget, script)
    ref.current!.append(container)
    const timer = setTimeout(() => {
      if (!container.querySelector('iframe')) fail(true)
    }, 16000)
    return () => {
      clearTimeout(timer)
      container.remove()
    }
  }, [options, type])
  return (
    <>
      <div className="external" ref={ref} hidden={error} />
      {error && <p>TradingView content unavailable. Check your connection and reopen this panel.</p>}
      <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
        {type === 'timeline' ? 'Market news' : 'Market quotes'} by TradingView ↗
      </a>
    </>
  )
}
