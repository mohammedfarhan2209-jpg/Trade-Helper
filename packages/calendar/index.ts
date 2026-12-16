import type { EventRow } from './schedule'
export const zones = {
  IST: 'Asia/Kolkata',
  UTC: 'UTC',
  'New York': 'America/New_York',
  London: 'Europe/London',
  Tokyo: 'Asia/Tokyo',
}
export const ranges = ['Upcoming', 'Today', 'Tomorrow', 'This week', 'All dates']
const formatters = new Map<string, Intl.DateTimeFormat>()
export function dateKey(ms: number, zone: string) {
  if (!formatters.has(zone))
    formatters.set(
      zone,
      new Intl.DateTimeFormat('sv-SE', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
    )
  return formatters.get(zone)!.format(ms)
}
export function status(row: EventRow, now: number) {
  const past =
    row.at !== undefined
      ? row.at <= now
      : row.date < dateKey(now, row.currency === 'JPY' ? 'Asia/Tokyo' : 'America/New_York')
  return row.status ?? (row.actual ? 'Released' : past ? 'Awaiting release' : 'Scheduled')
}
export function remaining(at: number, now: number) {
  const total = Math.max(0, Math.ceil((at - now) / 1000))
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    Math.floor(total / 86400) +
    'd ' +
    two(Math.floor(total / 3600) % 24) +
    'h ' +
    two(Math.floor(total / 60) % 60) +
    'm ' +
    two(total % 60) +
    's'
  )
}
export function inRange(row: EventRow, range: string, now: number, zone: string) {
  const today = Date.parse(dateKey(now, zone))
  const day = Date.parse(row.at === undefined ? row.date : dateKey(row.at, zone))
  const diff = (day - today) / 86400000
  const weekday = (new Date(today).getUTCDay() + 6) % 7
  switch (range) {
    case 'Today':
      return diff === 0
    case 'Tomorrow':
      return diff === 1
    case 'This week':
      return weekday + diff >= 0 && weekday + diff < 7
    case 'Upcoming':
      return (
        status(row, now) === 'Scheduled' ||
        (row.at !== undefined &&
          row.at <= now &&
          now - row.at < 86400000 &&
          status(row, now) !== 'Cancelled')
      )
    default:
      return true
  }
}
