# Trade Helper

## Public market dashboard · v0.2.0 candidate

Run `npm run build:public` and `npx vite preview apps/web --outDir dist-public`. Search for a symbol or select Crypto, Forex or US stocks. TradingView supplies indicative Binance spot charts for 30 USDT pairs, EUR/USD and GBP/USD via ICE Data Services, and delayed Cboe One prices for ten selected US companies. The list is curated, with no automatic ranking. Gold API supplies spot metal quotes with UTC timestamps. The chart can take several seconds to appear. Use the refresh button to reconnect.

TradingView and Gold API receive browser requests. Prices may differ by venue, be delayed or be unavailable. Check the status inside the chart. This is a display-only dashboard. Custom drawings and EMA settings described below belong to the separate development app.

## Local development dashboard

A browser-based market analysis project. Explore a development dashboard for 50 crypto assets, two metals and two currency pairs. Default development and the original v0.1.0 preview use simulated prices. Local markets mode includes Binance Spot crypto charts, Kraken currency charts and Gold API spot quotes. The basic offline build keeps feeds disabled.

![Desktop with simulated BTC/USDT candles](docs/desktop.png)

[Phone layout with simulated data](docs/phone.png)

Press `/` to find an instrument. Use the star to change the session watchlist. Scroll to zoom, drag to pan and use Reset view to return to the latest bar. All chart timestamps use UTC.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and visit the local URL printed by Vite. No API configuration or credentials are needed. The web app runs independently of the Worker.

For the approved local crypto integration, run `npm run dev:binance` from a permitted region. Open the loopback address Vite prints. Your browser connects directly to Binance for recent candles and quotes. No account or API key is needed. Unsupported markets remain unavailable. The live mode is excluded from static builds.

Run `npm run dev:markets` for the full local dashboard. The browser connects directly to the three providers without keys. Kraken reports venue-specific EUR/USD and GBP/USD trades. Quiet means there has been no fresh candle update for 15 seconds. Gold and silver show USD per troy ounce, the source timestamp and a 30-second refresh target. The dash in the watchlist means no 24-hour percentage was supplied. No metal candles are generated.

## Verification

Run `npm run check` for ESLint, Vitest, strict TypeScript and a Vite production build. Run `npm audit` to check known dependency advisories. Static output goes to apps/web/dist.

Install the test browser with `npx playwright install --only-shell chromium`, then run `npm run test:browser` for development, production and preview tests on ports 5173, 5177, 5178, 4174 and 4175. Run `npm run build:demo` for the labelled static preview in `apps/web/dist-demo`.

## Project guide

- [Architecture](ARCHITECTURE.md) covers the frontend, Worker and chart engine.
- [Status](PROJECT_STATUS.md) tracks milestones and [limitations](KNOWN_LIMITATIONS.md).
- [Deployment](DEPLOYMENT.md) describes release approvals. [Open the public simulated preview](https://trade-helper.pages.dev/).
- [Provider review](API_PROVIDERS.md) records data restrictions.

Trade Helper provides analysis tools only. It does not execute trades, guarantee returns or provide personalized investment recommendations.

## Chart indicators

Use **Indicators** to enable EMA 9 and 15 (the defaults), 20, 50, 100 or 200, or add a custom integer period from 1 to 1,000. Choose the color and thickness of each line. Save up to 12 lines and the volume preference in this browser. Settings do not sync across devices. Use Reset defaults and Save settings to restore the initial configuration.

Each EMA starts at the simple mean of its first full period of closes. The forming candle can change until it closes. The chart hides values without sufficient data. The histogram shows reported base asset volume in green for up or flat candles and red for down candles. Missing volume stays unavailable. The demo has no volume feed.

## Drawing on the chart

Select the pencil on a chart to open [the nine basic tools](DRAWING_TOOLS.md). Drag or tap twice to draw. Use the layers button to manage annotations for the current instrument. Saved drawings stay in this browser on this website.

## Economic calendar · Phase 7

In the public build, use the calendar in the header. Countdown times use the device clock. India Standard Time is the default. Choose a date range, country or region, currency, estimated impact or time zone. Upcoming includes the last 24 hours so a just-ended timer stays visible. All dates includes previous releases. Escape or the close button returns to the same chart.

The reviewed schedule covers selected dates from December 2026 through March 2027. Always check the original source before relying on a time. N/A means a value is unavailable. Estimated impact reflects the event type and cannot predict price movements.

## Public dashboard · Phase 8

Star a chart or open Watchlist to add any of the 44 markets. Use the arrows to reorder favorites and open a saved chart by selecting its name. Prices & changes loads one TradingView quotes table for saved charts. Scroll sideways on narrow screens. Gold and silver show spot quotes only.

News opens with TradingView stories for the selected chart. Official lists dated releases prioritized by estimated relevance. Today follows the saved time zone, Breaking covers the past hour, and Upcoming links to confirmed release times. These tabs use different sources and the coverage is selective.

Settings saves appearance, the calendar and news time zone, and the chart opening interval. The chart itself uses UTC. Saved symbols and preferences belong to this browser and website address. A preview and the main site have separate storage.

To serve the news endpoint locally, build with npm run build:public and use Cloudflare Pages development tooling from the repository root with apps/web/dist-public as the static directory. Static Vite preview alone cannot serve the function.
