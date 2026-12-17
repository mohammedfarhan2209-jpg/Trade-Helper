import { feeds, parseFeed, unique, type Source } from '../../packages/news'

async function readFeed(source: Source) {
  const response = await fetch(feeds[source], {
    // Pages supports manual mode. Reject any 3xx below without following its Location.
    redirect: 'manual',
    signal: AbortSignal.timeout(6500),
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
  })
  if (!response.ok || !response.body) throw Error('Feed unavailable')
  const reader = response.body.getReader()
  let size = 0,
    text = ''
  const decoder = new TextDecoder()
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    size += chunk.value.byteLength
    if (size > 512000) {
      await reader.cancel()
      throw Error('Feed too large')
    }
    text += decoder.decode(chunk.value, { stream: true })
  }
  return parseFeed(text + decoder.decode(), source, Date.now())
}
export async function onRequestGet({
  request,
  waitUntil,
}: {
  request: Request
  waitUntil: (task: Promise<unknown>) => void
}) {
  const key = new Request(new URL('/api/news', request.url))
  const cache = (caches as CacheStorage & { default: Cache }).default
  const hit = await cache.match(key).catch(() => undefined)
  if (hit) return hit
  const sources = Object.keys(feeds) as Source[]
  const results = await Promise.all(sources.map((source) => readFeed(source).catch(() => [])))
  const stories = unique(results.flat())
  const missing = sources.filter((_, i) => !results[i]?.length)
  const result = Response.json(
    { stories, missing, checked: Date.now() },
    {
      headers: {
        'Cache-Control': stories.length ? 'public, max-age=600' : 'public, max-age=120',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  )
  waitUntil(cache.put(key, result.clone()).catch(() => undefined))
  return result
}
