// Reviewed schedule snapshot. Dates without announced times stay in the source's local calendar.
export const reviewed = '2026-12-16T20:52:00Z'
const sources = {
  bls: ['BLS', 'https://www.bls.gov/schedule/2027/home.htm'],
  blsDec: ['BLS', 'https://www.bls.gov/schedule/2026/12_sched.htm'],
  bea: ['BEA', 'https://www.bea.gov/news/schedule/next-year'],
  beaDec: ['BEA', 'https://www.bea.gov/news/schedule'],
  census: ['US Census Bureau', 'https://www.census.gov/economic-indicators/calendar-listview.html'],
  censusDec: [
    'US Census Bureau',
    'https://www.census.gov/economic-indicators/calendar-listview-2026.html',
  ],
  fed: ['Federal Reserve', 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'],
  fedDec: ['Federal Reserve', 'https://www.federalreserve.gov/newsevents/2026-december.htm'],
  ecb: ['ECB', 'https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html'],
  boe: ['Bank of England', 'https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates'],
  boj: ['Bank of Japan', 'https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm'],
} as const
type Source = keyof typeof sources
export type Impact = 'High' | 'Medium' | 'Low'
export type EventRow = {
  name: string
  country: string
  currency: string
  impact: Impact
  source: string
  url: string
  date: string
  at?: number
  series?: string
  period?: string
  previous?: string
  actual?: string
  forecast?: string
  status?: 'Postponed' | 'Cancelled' | 'Released'
  updated?: string
}
const rows: EventRow[] = []
function add(
  key: Source,
  name: string,
  impact: Impact,
  date: string,
  time?: string,
  extra: Partial<EventRow> = {},
) {
  const [source, url] = sources[key]
  const [country, currency] =
    key === 'boe'
      ? ['United Kingdom', 'GBP']
      : key === 'boj'
        ? ['Japan', 'JPY']
        : key === 'ecb'
          ? ['Euro area', 'EUR']
          : ['United States', 'USD']
  rows.push({
    name,
    impact,
    country: country!,
    currency: currency!,
    date,
    at: time ? Date.parse(date + 'T' + time + ':00Z') : undefined,
    source,
    url,
    ...extra,
  })
}
add('boe', 'Bank Rate decision', 'High', '2026-12-17', '12:00')
add('ecb', 'Monetary policy decision', 'High', '2026-12-17', '13:15')
add('censusDec', 'Housing starts and building permits', 'Medium', '2026-12-17', '13:30')
add('blsDec', 'Import and export prices', 'Medium', '2026-12-17', '13:30')
add('boj', 'Policy meeting concludes', 'High', '2026-12-18')
add('beaDec', 'International transactions', 'Medium', '2026-12-18', '13:30')
add('blsDec', 'State employment and unemployment', 'Low', '2026-12-18', '15:00')
add('censusDec', 'Durable goods orders', 'Medium', '2026-12-23', '13:30')
add('censusDec', 'New home sales', 'Medium', '2026-12-23', '15:00')
add('fedDec', 'FOMC minutes', 'High', '2026-12-30', '19:00')
for (const day of ['2027-01-22', '2027-03-18']) add('boj', 'Policy meeting concludes', 'High', day)
for (const day of ['2027-01-27', '2027-03-17']) add('fed', 'FOMC rate decision', 'High', day)
for (const day of ['2027-02-04', '2027-03-18']) {
  add('boe', 'Bank Rate decision', 'High', day, '12:00')
  add('ecb', 'Monetary policy decision', 'High', day, '13:15')
}
// US releases at 08:30 Eastern. US summer time starts March 14, 2027.
const morning = (day: string) => (day < '2027-03-14' ? '13:30' : '12:30')
for (const day of ['2026-12-23', '2027-01-28', '2027-02-25', '2027-03-31']) {
  const key = day.startsWith('2026') ? 'beaDec' : 'bea'
  add(key, 'GDP estimate', 'High', day, morning(day))
  add(key, 'Personal income and PCE inflation', 'High', day, morning(day))
}
for (const day of ['2027-01-15', '2027-02-17', '2027-03-16'])
  add('census', 'Retail sales', 'High', day, morning(day))
for (const day of ['2027-01-05', '2027-02-02', '2027-03-09'])
  add('bls', 'Job openings and labor turnover', 'Medium', day, '15:00')
for (const [name, series, days, initial, prior, archive] of [
  [
    'Nonfarm payrolls · monthly change',
    'CES0000000001',
    ['2026-12-04', '2027-01-08', '2027-02-05', '2027-03-05'],
    '−6,000',
    '144,000',
    'empsit_12042026',
  ],
  [
    'Unemployment rate',
    'LNS14000000',
    ['2026-12-04', '2027-01-08', '2027-02-05', '2027-03-05'],
    '4.0%',
    '4.1%',
    'empsit_12042026',
  ],
  [
    'CPI · monthly change',
    'CUSR0000SA0',
    ['2026-12-10', '2027-01-13', '2027-02-11', '2027-03-10'],
    '−0.1%',
    '0.4%',
    'cpi_12102026',
  ],
  [
    'PPI · monthly change',
    'WPSFD4',
    ['2026-12-15', '2027-01-14', '2027-02-12', '2027-03-12'],
    '−0.1%',
    '0.1%',
    'ppi_12152026',
  ],
] as const) {
  days.forEach((day, i) => {
    const month = new Date(day)
    month.setUTCDate(0)
    const period = month.toISOString().slice(0, 7)
    add(i ? 'bls' : 'blsDec', name, 'High', day, morning(day), {
      series,
      period,
      previous: i === 0 ? prior : i === 1 ? initial : undefined,
      ...(i
        ? {}
        : { actual: initial, url: 'https://www.bls.gov/news.release/archives/' + archive + '.htm' }),
    })
  })
}
export const schedule = rows.sort((a, b) => (a.at ?? Date.parse(a.date)) - (b.at ?? Date.parse(b.date)))
