# Security

The Worker exposes only GET /health. The Worker handles no credentials, accounts, market requests or analytics. In Binance development mode, the browser sends public instrument identifiers directly to Binance over HTTPS and WSS. Never store secrets in Vite settings, committed files or logs. Use approved Worker secrets for future private keys.

CI has read-only repository access. Review the lockfile and run npm audit before release. Require source allowlists, input validation, throttling, sanitized feed content and tested security headers before exposing provider routes.

In markets development mode the browser also contacts api.gold-api.com, api.kraken.com and ws.kraken.com directly. These providers can see the requesting IP and requested instruments. The static builds omit these connections. No secret or trading permissions are used.
