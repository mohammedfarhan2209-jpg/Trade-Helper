import { useEffect, useMemo, useState, useRef } from 'react'
import { startFeed, type State, type Feed } from '../../../packages/market-data'
import { feedFor } from './providers'
import { pair, type Market, type Frame } from './markets'

export function useFeed(market: Market, frame: Frame, enabled: boolean) {
  const feed = useMemo(() => {
    if (!enabled) return
    const candidate = feedFor(market, frame)
    if (candidate?.pair === pair(market)) return candidate
  }, [market, frame, enabled])
  const [last, setLast] = useState<{ feed: Feed; state: State }>()
  const session = useRef<ReturnType<typeof startFeed>>(undefined)
  useEffect(() => {
    if (!feed) return
    const sync = () => {
      if (document.hidden) session.current?.pause()
      else if (session.current) session.current.resume()
      else session.current = startFeed(feed, (state) => setLast({ feed, state }))
    }
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      document.removeEventListener('visibilitychange', sync)
      session.current?.stop()
      session.current = undefined
    }
  }, [feed])
  if (!feed) return
  const state: State = last?.feed === feed ? last.state : { bars: [], status: 'Connecting' }
  return { ...state, source: feed.source, retry: () => session.current?.retry() }
}
