# Provider review

Binance Spot is approved for local crypto integration. Recheck terms and restrictions before approval.

- [Binance](https://www.binance.com/en/terms) and [Kraken](https://www.kraken.com/legal) need public display clearance, regional availability checks and feed testing. Preserve actual quote currencies.
- [Gold API](https://gold-api.com/faqs) advertises 30-second quotes. History and OHLC share ten free requests per hour. Complete intraday coverage is unresolved.
- [ECB](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) daily references require attribution and explicit fallback approval. Never generate OHLC from daily points.
- Review each official calendar and news source for permitted reuse. No synthetic market data in production.

## Binance Spot experiment

Public USDT pairs use the [market data only endpoints](https://github.com/binance/binance-spot-api-docs/blob/master/faqs/market_data_only.md). History uses UTC klines with base asset volume. One combined stream carried watchlist mini tickers and the active BTC candle. Mini tickers report rolling 24-hour statistics and only update on changes. Silence alone cannot establish connection health.

The dashboard now uses the same adapter as the probe in local Binance mode. Run `BINANCE_PROBE=1 npx vitest run tests/binance.test.ts` for the opt-in BTC history and streaming check from a permitted network. The broader sampling results are recorded in TEST_REPORT.md. Recheck regional access and public display rights before any public integration.

## Display review

[Binance Terms of Use](https://www.binance.com/en/terms), effective 27 October 2026, clause 27 covers use of Binance IP for non-commercial personal or internal business use. I found no express public redistribution grant in that clause. Access to public endpoints alone cannot establish public display rights. Check applicable regional and data-specific terms before publishing. [Spot stream reference](https://github.com/binance/binance-spot-api-docs/blob/master/web-socket-streams.md).
