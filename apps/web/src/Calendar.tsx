import { useEffect, useState, useRef } from 'react'
import { CalendarDays, X } from 'lucide-react'
import { schedule, reviewed, type EventRow } from '../../../packages/calendar/schedule'
import { zones, status, remaining, ranges, inRange } from '../../../packages/calendar'
import { watchResults } from '../../../packages/calendar/results'
import './calendar.css'
function Filter({
  name,
  items,
  value,
  change,
}: {
  name: string
  items: string[]
  value: string
  change: (value: string) => void
}) {
  return (
    <div>
      <small>{name}</small>
      <select aria-label={name} value={value} onChange={(e) => change(e.target.value)}>
        {items.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </div>
  )
}
function details(row: EventRow, now: number) {
  const state = status(row, now)
  if (!row.at) return state === 'Scheduled' ? 'Time unconfirmed' : state
  if (state !== 'Scheduled') return state
  return remaining(row.at, now)
}
const times = Object.fromEntries(
  Object.values(zones).map((timeZone) => [
    timeZone,
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone }),
  ]),
)
export function Calendar({
  timezone,
  setZone,
}: {
  timezone: keyof typeof zones
  setZone: (value: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, show] = useState(false)
  const [now, tick] = useState(Date.now)
  const [rows, update] = useState(() => schedule.map((row) => ({ ...row })))
  const [range, setRange] = useState('Upcoming')
  const [country, setCountry] = useState('All')
  const [currency, setCurrency] = useState('All')
  const [impact, setImpact] = useState('All')
  const zone = zones[timezone as keyof typeof zones]
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    const stop = watchResults(
      schedule.map((row) => ({ ...row })),
      update,
    )
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [])
  const next = rows.find(
    (row) => row.impact === 'High' && row.at && row.at > now && status(row, now) === 'Scheduled',
  )
  const visible = open
    ? rows.filter(
        (row) =>
          inRange(row, range, now, zone) &&
          (country === 'All' || country === row.country) &&
          (currency === 'All' || currency === row.currency) &&
          (impact === 'All' || impact === row.impact),
      )
    : []
  return (
    <>
      <button
        className="eventTrigger"
        onClick={() => {
          show(true)
          dialog.current?.showModal()
        }}
        aria-label="Economic calendar"
        aria-haspopup="dialog"
      >
        <CalendarDays size={18} />
        <span>Economic calendar</span>
        {next?.at && (
          <>
            <strong>Next · {next.name}</strong>
            <time>{remaining(next.at, now)}</time>
          </>
        )}
      </button>
      <dialog
        className="calendar"
        aria-labelledby="event-title"
        ref={dialog}
        onClose={() => show(false)}
      >
        <div className="calendarTop">
          <div>
            <h2 id="event-title">Economic calendar</h2>
            <p>Selected events through March 2027 · Schedule checked 16 Dec 2026</p>
          </div>
          <button aria-label="Close calendar" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <div className="calendarFilters">
          <Filter name="Date" items={ranges} value={range} change={setRange} />
          <Filter
            name="Country / region"
            items={['All', ...new Set(rows.map((row) => row.country))]}
            value={country}
            change={setCountry}
          />
          <Filter
            name="Currency"
            items={['All', ...new Set(rows.map((row) => row.currency))]}
            value={currency}
            change={setCurrency}
          />
          <Filter
            name="Impact"
            items={['All', 'High', 'Medium', 'Low']}
            value={impact}
            change={setImpact}
          />
          <Filter name="Time zone" items={Object.keys(zones)} value={timezone} change={setZone} />
        </div>
        <p className="calendarHelp">
          Upcoming includes the last 24 hours. Impact is estimated. Dates without a time use the source’s
          local date. Check the source for changes. Only the four US payroll, unemployment and inflation
          series check for results automatically.
        </p>
        <div
          key={[range, country, currency, impact, timezone].join()}
          className="eventList"
          tabIndex={0}
        >
          {!visible.length && (
            <p>
              No events match these filters.{' '}
              <button
                onClick={() => {
                  setRange('All dates')
                  setCountry('All')
                  setCurrency('All')
                  setImpact('All')
                }}
              >
                Show all events
              </button>
            </p>
          )}
          {visible.map((row) => (
            <section
              key={row.name + row.date}
              className={
                row.impact === 'High' && inRange(row, 'Today', now, zone) ? 'event today' : 'event'
              }
            >
              <div>
                <small>
                  {row.currency} · {row.country}
                </small>
                <h3>{row.name}</h3>
                <span className={'level ' + row.impact}>{row.impact} impact</span>
              </div>
              <div>
                {row.at ? times[zone]!.format(row.at) + ' ' + timezone : row.date + ' local'}
                <time>{details(row, now)}</time>
                {status(row, now) === 'Scheduled' && <small>Scheduled</small>}
              </div>
              <div className="values">
                {(['previous', 'forecast', 'actual'] as const).map((key) => (
                  <div key={key}>
                    <small>{key}</small>
                    {row[key] ?? 'N/A'}
                  </div>
                ))}
              </div>
              <div className="source">
                <a target="_blank" rel="noopener noreferrer" href={row.url}>
                  {row.source} ↗
                </a>{' '}
                · Updated {(row.updated ?? reviewed).slice(0, 16).replace('T', ' ')} UTC
              </div>
            </section>
          ))}
        </div>
      </dialog>
    </>
  )
}
