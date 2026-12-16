# Known limitations

The default demo uses static simulated history ending 15 June 2026 at 12:00 UTC. It does not model venue calendars or liquidity. Prices, percentage changes, ranges and sparklines are examples. Local Binance mode fetches up to 1,000 recent candles per chart and refreshes that window after a gap. It has no older-history pagination. Quiet pairs can show unavailable until the next mini ticker update. Production displays data unavailable.

Watchlist changes last until reload. News, calendar and general settings remain scheduled for later phases. Hosted Phase 2 CI passed. The v0.1.0 simulated preview is public. Real-device Safari, Firefox and long-running feed reliability remain unverified.

Local markets mode has no metals OHLC or daily percentage. Spot timestamps report provider retrieval. A quote older than 90 seconds is marked stale. Kraken candles follow this specific venue. A quiet stream can leave the last chart value unchanged until another trade arrives. Public display permissions remain unresolved for Kraken and Binance.

Long periods can exceed available history, especially on monthly charts. EMA values near the start of a history window can differ from providers that seed them with earlier data. Only exchange-reported traded volume is supported. No tick-count estimates or simulated volumes are shown.

Drawings are stored per browser origin. Clearing site data removes them. Temporary browser sessions and blocked storage can prevent persistence. Undo history does not survive page reloads. The chart overlay assumes the current linear price scale and continuous UTC bars. Touch tests use Chromium emulation.

## Public market dashboard · v0.2.0 candidate

The embedded chart has its own controls. Trade Helper drawings and local indicators cannot be layered over it. The chart reports its own time and status. The app cannot inspect cross-origin prices or detect every outage. Some networks block the widget. Reload or use the TradingView link if blank. Gold and silver have no candles.

## Calendar

Current coverage is selected events through March 2027. Schedule revisions and non-BLS results require manual updates. No comprehensive speech feed or consensus forecasts. An unverified past event stays awaiting release until verified. No guarantee of availability, immediate publication or synchronization between devices. Countdown accuracy depends on the device clock.

## Phase 8

TradingView controls widget headlines, quote availability and percentage changes. Changes inside the embedded chart cannot be read back by the app. Use Settings for the opening interval. The custom EMA and drawing controls remain in the local editor. Only the separate official feed can be categorized and deduplicated by Trade Helper. It is not a comprehensive real-time breaking news service. US stock pricing remains delayed. Shared networks and browsers that restrict external content or local storage may limit features.
