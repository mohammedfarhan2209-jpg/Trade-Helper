# Provider review

Binance Spot is approved for local crypto integration. Recheck terms and restrictions before approval.

- [Binance](https://www.binance.com/en/terms) and [Kraken](https://www.kraken.com/legal) need public display clearance and regional availability checks. Preserve actual quote currencies.
- [Gold API](https://gold-api.com/faqs) advertises 30-second quotes. History and OHLC share ten free requests per hour. Complete intraday coverage is unresolved.
- [ECB](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) daily references require attribution and explicit fallback approval. Never generate OHLC from daily points.
- Review each official calendar and news source for permitted reuse. No synthetic market data in production.

## Binance Spot experiment

Public USDT pairs use the [market data only endpoints](https://github.com/binance/binance-spot-api-docs/blob/master/faqs/market_data_only.md). History uses UTC klines with base asset volume. One combined stream carried watchlist mini tickers and the active BTC candle. Mini tickers report rolling 24-hour statistics and only update on changes. Silence alone cannot establish connection health.

The dashboard now uses the same adapter as the probe in local Binance mode. Run `BINANCE_PROBE=1 npx vitest run tests/binance.test.ts` for the opt-in BTC history and streaming check from a permitted network. The broader sampling results are recorded in TEST_REPORT.md. Recheck regional access and public display rights before any public integration.

## Display review

[Binance Terms of Use](https://www.binance.com/en/terms), effective 27 October 2026, clause 27 covers use of Binance IP for non-commercial personal or internal business use. I found no express public redistribution grant in that clause. Access to public endpoints alone cannot establish public display rights. Check applicable regional and data-specific terms before publishing. [Spot stream reference](https://github.com/binance/binance-spot-api-docs/blob/master/web-socket-streams.md).

## Phase 3 metals and currencies review, 16 December 2026

The owner approved Gold API spot quotes and Kraken FX for local integration. Test results describe access from the development environment. Access from a user's region and uninterrupted service cannot be inferred.

### Gold API for XAU/USD and XAG/USD

The [FAQ](https://gold-api.com/faqs) identifies both prices as spot USD per troy ounce. [Terms section 9](https://gold-api.com/terms) permits commercial use in websites and apps. Attribution is appreciated. Display the source, unit, update cadence and provider timestamp. That timestamp records when the provider fetched its source. No exchange tick timestamp or streaming guarantee was established.

The [documented API](https://gold-api.com/llms.txt) supports browser requests without credentials for current prices. The FAQ lists six quote requests per second and a 30-second refresh. Respect caching and the stricter anti-spam language in section 4. Stagger requests for the two symbols, wait at least 30 seconds per symbol, pause in hidden tabs and stop on throttling. That works out to at most four steady-state calls per minute per visible client. No documented WebSocket or specific country exclusion was identified. Expected quote cost ₹0.

History and OHLC require a key and share ten free calls per hour. Hour and minute history grouping require a paid plan. One OHLC range summary does not provide a series of intraday candles. The dashboard uses quotes only and explains the missing chart. Do not build candles from sampled quotes.

### Kraken for EUR/USD and GBP/USD

These are Kraken venue trades. Label the venue and preserve zero-trade intervals. [Public OHLC](https://docs.kraken.com/api-reference/market-data/get-ohlc-data) provides up to 720 completed intervals plus a forming bar. Verified 1m, 5m, 15m, 1h, 4h, 1D and 1W. Weekly bars sampled here start Thursday UTC. A calendar month must use complete daily coverage and explicit calendar boundaries. A fixed 15-day bar is unsuitable.

[WebSocket v2](https://docs.kraken.com/exchange/api-reference/spot-websocket-v2/ohlc) supports both symbols in one connection and updates on trades. Track heartbeat health separately from trade age. [REST guidance](https://support.kraken.com/articles/206548367-what-are-the-api-rate-limits-) recommends at most one public call per second. [WebSocket guidance](https://docs.kraken.com/exchange/guides/websockets/introduction) lists about 150 connection attempts per IP per rolling ten minutes. No concurrent connection allowance was confirmed. Both forex tickers share one connection. The selected forex chart uses a second connection with bounded reconnects. No keys or paid services required for the tested calls.

[Global terms section 8](https://www.kraken.com/legal/global-terms) restrict use of content to one's own benefit and require permission for other uses. [Regional terms](https://www.kraken.com/legal) vary. Keep any approved evaluation local pending applicable rights. Never publish a venue feed based only on API availability.

### Other options

The ECB daily XML returned reference rates. GBP/USD can be derived from USD per EUR divided by GBP per EUR for the same date. This is a daily estimate only. No fallback approved. [Pyth documentation](https://docs.pyth.network/llms.txt) specifies a key for Hermes price access. Feed metadata lists all four symbols. No authenticated prices requested or rights assumed.

## Public market dashboard · v0.2.0 candidate

[Official TradingView widget](https://www.tradingview.com/widget-docs/widgets/charts/advanced-chart/) · [FAQ](https://www.tradingview.com/widget-docs/faq/data/) · [worldwide](https://www.tradingview.com/widget-docs/markets/worldwide/) · [US](https://www.tradingview.com/widget-docs/markets/north-america/) · [terms](https://www.tradingview.com/policies/).

One free chart at a time, with attribution. TradingView controls history, intervals (initially one hour), refresh, connection limits, availability by region and symbol, and market status. No API keys or direct socket use. No numerical widget quota or uptime guarantee assumed. The FAQ describes crypto and FX as real-time. The embedded charts label prices indicative. US equities use delayed Cboe One data. No extraction, redistribution outside the widget or transfer to the drawing editor. Gold API remains quote-only, with timestamps and a stale warning after 90 seconds.

## Phase 7 calendar

The schedule contains selected public facts with original links in packages/calendar/schedule.ts. The release times for the [ECB](https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html) and [Bank of England](https://www.bankofengland.co.uk/monetary-policy) follow their published meeting-day conventions. [ECB reuse](https://www.ecb.europa.eu/services/disclaimer/html/index.en.html) requires accuracy and attribution. [Bank of Japan](https://www.boj.or.jp/en/about/copyright.htm) credit is retained for noncommercial use. Recheck terms before commercialization. FOMC and Japanese meeting dates have no countdown without confirmed times. Selected US fiscal and economic releases use Eastern time converted to UTC. The next schedule revision needs a fresh review of additions, cancellations, postponements and new times, including Fed speeches.

[US Bureau of Labor Statistics API v1](https://www.bls.gov/developers/api_faqs.htm) allows 25 daily queries without registration. This browser requests only exact reporting months from four seasonally adjusted series. CPI-U CUSR0000SA0 and final demand PPI WPSFD4 show monthly percentage changes from index levels. CES0000000001 shows the difference in payrolls converted from thousands. LNS14000000 shows the unemployment rate. Data can be preliminary and revised. December archived releases were checked against the series. Subsequent results show the first successful local reading for each release. Values can differ between devices after revisions.

A visible tab checks eligibility each minute. Each eligible series can retry every 15 minutes for the first hour, then every four hours for seven days. Successful results and request times are stored in browser storage. A best-effort limit of 20 requests in 24 hours leaves headroom. Multiple devices on a shared network can still hit provider limits. No account or API key is needed. Failed queries leave the status unconfirmed. This is a release schedule with selected figures, without historical chart feeds or WebSockets.

## Phase 8 news and quotes

The news function reads only the [Federal Reserve](https://www.federalreserve.gov/feeds/press_all.xml), [BLS](https://www.bls.gov/feed/bls_latest.rss) and [ECB](https://www.ecb.europa.eu/rss/press.html) public RSS feeds. Items keep the source name, original title, publication timestamp and original link. No article text, images or paywalled content are copied. Related markets and topic labels are inferred locally. The ECB supplies some interviews and speeches. Review its [terms](https://www.ecb.europa.eu/services/disclaimer/html/index.en.html) before any commercial change. The [Bank of England](https://www.bankofengland.co.uk/legal) requires further permission review and is excluded from news.

Only one selected-symbol TradingView timeline or a saved-symbol quotes widget loads alongside the active chart, on demand. Provider attribution remains visible. No iframe data is extracted. Different instruments may have no headlines, limited history, delayed prices or regional restrictions. Percentage changes for spot metals remain unavailable. The widget controls timestamps and coverage for its own stories.
