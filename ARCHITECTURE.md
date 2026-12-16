# Architecture

One npm project contains a Vite, React and Tailwind frontend under apps/web, a Hono Worker under apps/worker and provider-independent instrument identities under packages/instruments. TypeScript checks all three.

Lightweight Charts handles chart rendering. The development entry loads deterministic fixtures behind import.meta.env.DEV. A bounded chart cache and separate watchlist summaries limit memory use. Future phases add basic Canvas primitives, browser IndexedDB for drawings and local preferences. Approved feeds must supply source, quote currency, as-of time, freshness and supported intervals. Use one active chart stream. Bound requests and cache permitted responses using Workers KV only after provisioning approval.

Keep credentials on the Worker. Timer updates and EMA calculations run locally. No account or server database is planned.

## Market data sessions

The local Phase 3 work adds a feed interface in packages/market-data. A feed must match the requested pair, provide UTC candle times in seconds and send observation times in milliseconds. Adapters must respect cancellation, supply complete candle snapshots, and define the next eligible open using the market calendar. The UTC interval helper is for continuous markets only.

A visible chart opens one subscription and requests a history window. History alone stays labelled historical. A recent stream observation is required for live status. Missing closes, gaps or a 15-second silence cause a fresh history request with bounded retry delays. Hidden tabs cancel the session. The chart updates the latest candle in place and reconciles longer changes from history. The local Binance mode maps only approved crypto bases quoted in USDT. It uses one active kline stream and a combined mini ticker stream for the watchlist and selected crypto. Both stop on page hide. Quote rows expire after 60 seconds. History HTTP 4xx responses stop automatic retries.

## Local markets

The markets development mode adds two staggered Gold API quote requests every 30 seconds and one Kraken ticker subscription for both currency pairs. A selected forex chart adds one Kraken OHLC stream. A 15-second gap in trades marks the chart Quiet while heartbeat messages keep the connection healthy. Transport loss or a new interval without a final close triggers a history refresh. The monthly chart aggregates UTC daily bars, skips a partial leading month and replaces the active day on every update. Weekly bars follow the exchange boundary. Hidden tabs stop all market connections.

## Drawing layer

A series primitive schedules one projection per animation frame when chart scales change. An SVG overlay uses price scale coordinates and fractional UTC candle positions, including calendar months. Pointer capture drives drag edits. Each completed gesture records a single undo snapshot. The versioned local storage key includes data mode and instrument. Parse failures leave invalid drawing records untouched and edits in memory. Toolbar preferences use a separate local key.

## Public market dashboard · v0.2.0 candidate

The public Vite entry uses React for navigation and Gold API quotes. One official TradingView chart is mounted for the selected instrument. Only the local markets entry passes a Kraken socket to the shared poller. The public bundle excludes the private dashboard, simulated series and direct exchange adapters.

## Phase 7

Calendar state lives in a separate React component so one-second ticks preserve the chart. Timed events use UTC milliseconds and IANA time zones. Date-only entries use the issuing institution's local date. The event list uses a Monday-based week. The browser only polls BLS after release. The remaining schedule is a versioned snapshot. High estimated impact covers monetary policy decisions and minutes, GDP, US payrolls, unemployment, inflation and retail sales. Medium covers secondary national releases including housing and job openings. Low covers regional labor releases. Ratings are editorial estimates.

## Phase 8

The Pages Function at /api/news returns a common JSON response. Each edge cache miss may request three RSS feeds in parallel. Cache lifetime is ten minutes for a usable response or two minutes when all feeds fail. The News panel checks every ten minutes while visible and reuses results in memory. Source outages are labeled. Filtering and sorting happen in the browser. The TradingView frames remain isolated from app data processing. Preferences use a separate versioned local storage key and preserve the local editor's storage.
