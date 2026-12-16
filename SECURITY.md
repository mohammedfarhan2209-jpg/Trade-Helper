# Security

The Worker exposes only GET /health. The Worker handles no credentials, accounts, market requests or analytics. In Binance development mode, the browser sends public instrument identifiers directly to Binance over HTTPS and WSS. Never store secrets in Vite settings, committed files or logs. Use approved Worker secrets for future private keys.

CI has read-only repository access. Review the lockfile and run npm audit before release. Require source allowlists, input validation, throttling, sanitized feed content and tested security headers before exposing provider routes.

In markets development mode the browser also contacts api.gold-api.com, api.kraken.com and ws.kraken.com directly. These providers can see the requesting IP and requested instruments. The static builds omit these connections. No secret or trading permissions are used.

## Public market dashboard · v0.2.0 candidate

The public page loads the official TradingView script which runs with page privileges and embeds a provider frame. The page holds no credentials, personal trading state or private APIs. Gold API requests omit credentials. Visitors disclose normal connection metadata to these third parties. Keep any future authenticated dashboard on a separate origin.

## Phase 8

The only function route uses three fixed HTTPS destinations and rejects redirects. It accepts no user-supplied feed addresses. Limit each source to 512,000 bytes and 6.5 seconds. Accept only original HTTPS origins with no embedded credentials. Render titles as text and use source links with noopener and noreferrer. No user preferences or symbols are sent to the news endpoint. The separate third-party widgets receive selected symbols and browser metadata. Watchlists are local convenience data, not private records.
