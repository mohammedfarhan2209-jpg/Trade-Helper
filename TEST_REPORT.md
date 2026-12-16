# Local Phase 1 checks

Node 24.22.3 and npm 11.19.1. ESLint, strict TypeScript and Vite production build passed. Vitest passed four tests across two files covering Worker health, unknown route handling, crypto count and uniqueness, and exact metals and FX pairs. npm audit reported zero known vulnerabilities at check time.

Browser, market data, production, performance and comprehensive security testing remain pending.

[GitHub Actions Verify](https://github.com/mohammedfarhan2209-jpg/Trade-Helper/actions/runs/49667256398) passed on ad951bf. The Ubuntu job completed npm ci, npm run check and the high-severity audit gate in 14 seconds.

## Phase 2 local verification

- ESLint, strict TypeScript and production build passed. JavaScript was 130.26 kB gzip, CSS 4.55 kB gzip. npm audit found zero known vulnerabilities.
- All six Vitest tests passed, including OHLC invariants across 54 markets and eight intervals and UTC week and month boundaries.
- Four Playwright Chromium tests passed in 16.5 seconds with CI mode enabled locally. Coverage includes crosshair, view controls, watchlist and search, emulated phone touch, eight widths from 320 to 1440 pixels and production data isolation.
- Corrected a canvas stacking issue, switched simulated reference prices to symbol keys and made the loading-state test selector unambiguous. Test servers use strict ports to avoid stale Vite process locks.
- Hosted verification, live data and physical device testing remain pending.

## Phase 2 GitHub verification

[Verify run 49669256609](https://github.com/mohammedfarhan2209-jpg/Trade-Helper/actions/runs/49669256609) passed on 8a9591e. Six unit tests and four Chromium tests passed. Lint, type checks and production build succeeded. npm audit reported zero vulnerabilities.

## v0.1.0 preview preparation

Production and demo builds passed locally. Six unit and five Chromium tests passed, including the explicit simulated-data notice on narrow and full-screen views and no external requests in the demo test. npm audit reported zero vulnerabilities.

[Hosted preview verification](https://github.com/mohammedfarhan2209-jpg/Trade-Helper/actions/runs/49677069189) passed on b979815, including both builds, Chromium tests and the dependency audit.

Cloudflare Pages reported success for b979815. The project URL returned HTTP 200 via curl with system TLS validation. The HTML, scripts, styles and logo matched dist-demo byte for byte. Direct Chromium navigation in this workspace failed with ERR_CERT_AUTHORITY_INVALID. Fresh 1366px and 390px Chromium contexts using system-validated HTTPS asset fetches rendered the simulation notice, chart and ETH/USDT 4h selection correctly. User also reported successful access on their laptop.

## Phase 3 local foundation

ESLint, TypeScript, both builds, 12 Vitest cases and 6 Chromium tests passed. npm audit reported no known vulnerabilities. Excluded generated dist-demo files from lint after a repeat-build failure. A browser-only fixture verified the time axis stayed identical across a simulated price update after zooming, one subscription remained after switching pairs, and switching to an unsupported pair stopped it. No real feed or provider-specific behavior has been validated.

## Binance Spot local experiment, 16 December 2026 UTC

- Sampled 50 USDT pairs across 1m, 5m, 15m, 1h, 4h, 1d, 1w and 1M. All 400 public REST requests succeeded. Checked 10,440 candles (125 one-minute bars per pair and up to 12 for each other interval) for contiguous timestamps, durations, price bounds, nonnegative volume and latest window freshness.
- For each pair, aggregated 60 one-minute candles using decimal arithmetic. All 50 matched Binance's completed 23:00 UTC hourly OHLC and base volume for December 15.
- A 90-second combined WebSocket sample delivered 1,378 mini ticker updates covering all 50 pairs and 44 BTC one-minute candle events. Both closed BTC candles matched subsequent REST readings for all five values. These comparisons check internal consistency across Binance endpoints. They do not establish independent market accuracy or long-term uptime.
- The opt-in BTC probe passed initial history, live updates, pause, fresh history and resumed updates. Default run passed 13 tests and skipped the opt-in case. Both cases in the probe file passed with the flag enabled. Lint, type checks, production and demo builds, and six Chromium tests passed. npm audit reported zero known vulnerabilities. Neither web bundle contained the Binance endpoint.
- GitHub listed verify from Actions app 15368 as required for everyone on main. Both verify and Cloudflare Pages succeeded for b979815. No merge or deployment was triggered during testing.

## Local Binance integration

The opt-in probe passed with the shared adapter. Direct Chromium initially rejected the workspace network certificate. Repeated the checks in an isolated test profile using trusted system certificates, with TLS validation enabled. Verified BTC/USDT hourly and ETH/USDT hourly and monthly live candles, plus all six default crypto watchlist quotes. At 390px, taking the browser offline produced Stale. Closing the active socket separately produced Disconnected. Both tests returned to Live after a second history request without a manual retry.

Fixed an ambiguous watchlist locator during testing. Final checks passed lint, type checking, 15 offline unit tests, seven Chromium tests, both builds and npm audit (zero known vulnerabilities). The live probe is opt-in and skipped in offline runs. The browser suite uses intercepted data for Binance mode and verifies switching instruments, watchlist changes in price and the unsupported metal state. Neither static bundle contains the Binance endpoints.

## Phase 3 provider evaluation, 16 December 2026 UTC

- Gold API returned three positive USD spot quotes for each of XAU and XAG. Source timestamps advanced and prices changed in both series. These six readings do not establish tick-level latency. No authenticated history was accessed.
- Kraken returned 9,358 rows across 14 pair and interval combinations, including forming bars. All sampled timestamps were continuous at the requested interval. Prices were positive and within OHLC bounds. Volume and trade counts were nonnegative. For each pair 143 five-minute, 47 fifteen-minute and 11 hourly completed OHLC bars matched aggregation from one-minute records with trades. Total 402 of 402.
- Kraken accepted one WebSocket subscription for both pairs. The 85-second sample received 35 EUR/USD and two GBP/USD candle updates. The last EUR/USD reading for 05:57 and GBP/USD reading for 05:58 matched completed REST candles including volume and trade count. GBP/USD at 05:57 had zero trades in REST and no trade update. The stream and REST checks establish internal consistency only.
- ECB daily reference XML parsed for 15 December. Pyth feed metadata matched the requested symbols. Neither was connected to the app. No substitute instruments, credentials or paid plans used.
- Documentation only. No application changes or deployment. Existing browser and unit tests were not rerun for this review.

## Local metals and forex integration

Direct Chromium checks in a test profile using the workspace system trust roots confirmed Gold API XAU and XAG quotes in USD per troy ounce, a 30-second advance in the gold source timestamp, both Kraken tickers and live hourly candles for EUR/USD and GBP/USD. Checked GBP/USD one-minute, weekly and aggregated calendar-month history. A 390px viewport retained its width on the gold screen. Forcing the active Kraken socket closed triggered a disconnected state and a second successful history request.

ESLint, strict TypeScript, both builds, 17 offline unit cases and eight Playwright cases passed. The opt-in Binance probe was skipped. Automated fixtures covered stale metal quotes, rejected malformed values, missing-day rejection, leap-month aggregation, reconnection to live updates and removal of the previous chart when switching to metals. npm audit found zero known vulnerabilities. No Binance, Kraken or Gold API endpoints appeared in either static JavaScript build. No public release.

## Phase 4 indicators and volume

Lint, strict TypeScript, both static builds, 21 offline unit tests and 10 Chromium tests passed. The optional Binance test ran separately and received 1,000 one-minute candles before and after resuming. npm audit reported zero known vulnerabilities. Neither static build included market provider endpoints.

Unit cases covered the simple mean seed, a hand-calculated EMA sequence, all presets, custom periods, repeated forming candle calculations, missing versus zero volume, color direction and invalid settings. Desktop and 375px browser tests saved and restored a custom EMA, removed a preset and reset defaults. The feed test verified a forming close updated EMA 9 to 50.80 without shifting the zoomed time axis.

A live BTC/USDT Chromium session showed reported volume and EMAs on all eight intervals. Monthly EMA 200 correctly indicated insufficient history. Seven frame switches took approximately 1.2 to 2.9 seconds each in this session, including network time and a 250ms observation delay. These samples do not establish a latency guarantee.

## Phase 5 basic drawing tools

The first visual check caught a chart-sized SVG inheriting the 18px icon style and overlapping selection and zoom controls. Explicit pane dimensions and separated controls fixed both issues. The first browser test used an ambiguous text field locator. The revised test identifies the annotation field by name.

Final local checks passed ESLint, strict TypeScript, both builds, 24 offline unit tests and 15 Chromium browser tests. The opt-in Binance network probe was skipped. npm audit reported zero known vulnerabilities. No provider URLs appeared in the static JavaScript bundles.

All nine tools were created with mouse input and again with emulated touch at 375px, then restored after reload. Browser tests covered moving and resizing a trendline, edit styling, lock, duplicate, hide, clear, undo, redo, pan, zoom, resize, timeframe changes, instrument isolation, magnet snapping and saved defaults. Unit cases covered coordinate round trips on all eight frames, including leap-month boundaries. The illustrated example uses simulated data. No real-device or cross-browser claim is implied.

## Public market dashboard · v0.2.0 candidate

Checked the official widget visually in Chromium for all 30 Binance USDT pairs, two ICE forex pairs and ten Cboe One stocks. ETH and BNB took a second check with a longer wait. Observed BTC price movement, updated XAU and XAG values and UTC timestamps, and 15-minute US data delays. Checked desktop and phone layouts. No reliance on direct exchange endpoints for this build. Availability varies by network.

Local lint, types, builds and 24 unit tests passed. The opt-in direct Binance probe was skipped. npm audit reported zero vulnerabilities. The Pages-mode artifact matched the public build byte for byte. No direct exchange or simulated series endpoints found in the public bundle.
All 16 Playwright tests passed, including public provider failure, search, market switching, narrow layout and stale quote handling.

## v0.2.0 public deployment · 2026-12-16

Both verify jobs, Pages preview, Pages production and post-merge verify passed. Production JS and CSS matched the tested public build. Signed-out Chromium loaded BTC/USDT and delayed NVDA on desktop and EUR/USD at phone width. Observed changing BTC prices and refreshed gold and silver quotes after 30 seconds.

## Phase 7 · Local

Lint, type checking, baseline, public and demo builds passed. 28 unit tests passed, with the optional direct Binance probe skipped. All 17 browser tests passed. npm audit reported zero vulnerabilities. Verified phone and desktop calendar layouts. Tested UTC rollover, DST, Monday weeks, missing observations, status overrides, calendar filters, release time transitions and preserving the chart. Recalculated the most recent four archived figures using the official BLS series and confirmed agreement. Future release polling used a controlled browser fixture.

## Phase 8 · Local validation

31 unit tests passed, one optional direct Binance probe skipped. All 18 Chromium tests passed, including persistence, reordering, clock settings, news failure and cached feed handling. Type checking, lint and builds passed. npm audit reported no vulnerabilities. The local Pages emulator returned no RSS items. Running the same bundled function with network access through Node returned 36 items from all three sources. Verify hosted feed access before production. TradingView market headlines and watchlist quote widgets were checked separately in Chromium.
