import { it, expect } from 'vitest'
import { schedule } from '../packages/calendar/schedule'
import { remaining, status, inRange, dateKey, zones } from '../packages/calendar'
import { readResult } from '../packages/calendar/results'
const cpi = schedule.find((r) => r.series === 'CUSR0000SA0' && r.period === '2026-12')!
it('keeps exact UTC times and date-only meetings distinct', () => {
  expect(schedule).toHaveLength(48)
  expect(new Set(schedule.map((r) => r.date + r.name)).size).toBe(schedule.length)
  for (const row of schedule) {
    expect(row.url).toMatch(/^https:\/\//)
    if (row.at !== undefined) expect(new Date(row.at).toISOString().slice(0, 10)).toBe(row.date)
  }
  expect(schedule.find((r) => r.currency === 'JPY')?.at).toBeUndefined()
  expect(cpi.at).toBe(Date.parse('2027-01-13T13:30Z'))
})
it('uses a Monday week, local midnight and US DST', () => {
  const now = Date.parse('2027-01-12T19:00Z')
  expect(inRange(cpi, 'Today', now, zones.IST)).toBe(true)
  expect(inRange(cpi, 'Tomorrow', now, zones.UTC)).toBe(true)
  expect(inRange(cpi, 'This week', Date.parse('2027-01-10T10:00Z'), zones.UTC)).toBe(false)
  expect(inRange(cpi, 'This week', now, zones.UTC)).toBe(true)
  expect(dateKey(Date.parse('2027-03-15T04:15Z'), zones['New York'])).toBe('2027-03-15')
  const retail = schedule.filter((r) => r.name === 'Retail sales')
  expect(retail.map((r) => new Date(r.at!).getUTCHours())).toEqual([13, 13, 12])
})
it('waits for evidence at zero, keeps the event visible and respects overrides', () => {
  const at = cpi.at!
  expect(remaining(at, at - 90061000)).toBe('1d 01h 01m 01s')
  expect(remaining(at, at + 1)).toBe('0d 00h 00m 00s')
  expect(status(cpi, at)).toBe('Awaiting release')
  expect(inRange(cpi, 'Upcoming', at, zones.UTC)).toBe(true)
  expect(status({ ...cpi, actual: '0.0%' }, at)).toBe('Released')
  for (const state of ['Postponed', 'Cancelled'] as const)
    expect(status({ ...cpi, status: state }, at)).toBe(state)
})
it('matches the exact series and reference month, handling missing data without invented values', () => {
  const data = [
    { year: '2026', period: 'M12', value: '101' },
    { year: '2026', period: 'M11', value: '100' },
  ]
  const raw = { status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: cpi.series, data }] } }
  expect(readResult(raw, cpi)?.actual).toBe('1.0%')
  expect(readResult(raw, { ...cpi, series: 'WPSFD4' })).toBeUndefined()
  expect(readResult(raw, { ...cpi, period: '2027-01' })).toBeUndefined()
  data[0]!.value = '-'
  expect(readResult(raw, cpi)).toBeUndefined()
  expect(readResult(null, cpi)).toBeUndefined()
})
