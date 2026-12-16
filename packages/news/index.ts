export const feeds = {
  'Federal Reserve': 'https://www.federalreserve.gov/feeds/press_all.xml',
  ECB: 'https://www.ecb.europa.eu/rss/press.html',
  BLS: 'https://www.bls.gov/feed/bls_latest.rss',
}
export type Source = keyof typeof feeds
export type Story = { title: string; url: string; time: number; source: Source }
export type Bulletin = { stories: Story[]; missing: Source[]; checked: number }
export function validLink(url: string, source: Source) {
  try {
    const u = new URL(url)
    return (
      Object.hasOwn(feeds, source) &&
      u.origin === new URL(feeds[source]).origin &&
      !u.username &&
      !u.password
    )
  } catch {
    return false
  }
}
function field(item: string, key: string) {
  const raw = item.split('<' + key + '>')[1]?.split('</' + key + '>')[0] ?? ''
  return raw
    .trim()
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}
// Only accept the simple item/title/link/pubDate fields of the fixed RSS feeds.
export function parseFeed(text: string, source: Source, now: number) {
  const stories: Story[] = []
  for (const part of text.split('<item>', 61).slice(1)) {
    if (!part.includes('</item>')) continue
    const item = part.split('</item>')[0]!
    const title = field(item, 'title'),
      url = field(item, 'link'),
      stamp = field(item, 'pubDate')
    const time = Date.parse(stamp)
    if (
      !title ||
      title.length > 600 ||
      /[<>]/.test(title) ||
      !validLink(url, source) ||
      !/:\d\d (?:GMT|UTC|Z|[+-]\d{4})$/.test(stamp) ||
      !Number.isFinite(time) ||
      time > now
    )
      continue
    stories.push({ source, title, url, time })
  }
  return stories
}
export function unique(stories: Story[]) {
  const urls = new Set<string>(),
    titles = new Set<string>()
  return [...stories]
    .sort((a, b) => b.time - a.time)
    .filter((s) => {
      const url = s.url.split(/[?#]/)[0]!,
        title = s.title.toLowerCase().replace(/\s+/g, ' ')
      if (urls.has(url) || titles.has(title)) return false
      urls.add(url)
      titles.add(title)
      return true
    })
}
export function classify(story: Story) {
  const euro = story.source === 'ECB'
  const macro =
    /inflation|consumer price|economic indicators|monetary policy|interest rate|open market committee|employment|federal funds/i.test(
      story.title,
    )
  const crypto = /\b(bitcoin|crypto|digital assets?|stablecoins?|ethereum)\b/i.test(story.title)
  const markets = euro ? ['EUR/USD'] : ['EUR/USD', 'GBP/USD']
  if (macro && !euro) markets.push('Gold', 'Silver', 'US stocks')
  if (crypto) markets.push('Crypto')
  const topic = crypto
    ? 'Digital assets'
    : macro
      ? 'Economy and monetary policy'
      : euro
        ? 'Euro area and banking'
        : 'US banking and regulation'
  return { markets, topic }
}
