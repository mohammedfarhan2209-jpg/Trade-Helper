# Security

The original public health Worker exposes only GET /health. That Worker handles no credentials, accounts, market requests or analytics. In Binance development mode, the browser sends public instrument identifiers directly to Binance over HTTPS and WSS. Never store secrets in Vite settings, committed files or logs. Use approved Worker secrets for future private keys.

CI has read-only repository access. Review the lockfile and run npm audit before release. Require source allowlists, input validation, throttling, sanitized feed content and tested security headers before exposing provider routes.

In markets development mode the browser also contacts api.gold-api.com, api.kraken.com and ws.kraken.com directly. These providers can see the requesting IP and requested instruments. The static builds omit these connections. No secret or trading permissions are used.

## Private dashboard

The separate private Worker uses one high-entropy owner password supplied as an encrypted Worker secret. It rejects missing bindings and passwords outside 32–128 printable non-space ASCII characters. Generate a random password. Length alone cannot ensure strength. This single-owner mechanism is unsuitable for reused passwords, shared accounts or multi-user access. It has no multifactor authentication.

The Worker checks HTTPS, same-origin form submission, content type, length and a login rate limit of six requests per minute per client IP at each Cloudflare location. The limit is approximate and not global. The login page requests no scripts or dashboard assets. Signed cookies are host-only, Secure, HttpOnly and SameSite Strict with an eight-hour absolute expiry. Session signatures use HMAC-SHA-256 over origin, expiry and a random nonce. Authentication is required before asset access. Cookies are never forwarded to the asset binding. Responses prohibit shared storage and framing. Browser connections are restricted to the dashboard and required market providers.

Sign-out removes the cookie from the current browser profile. There is no server-side session database. A previously copied cookie or another device's session remains valid until expiry or password rotation. Rotate the Worker secret to invalidate all sessions. The app rechecks visible sessions every minute and on return. An unavailable check locks the chart. No private credentials belong in the repository, frontend or URLs.
