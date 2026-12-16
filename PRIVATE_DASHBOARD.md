# Private dashboard

This single-owner build is separate from the public simulation. It has been tested locally. It has no deployed address yet. Do not use a Pages preview, Vite dev server or unprotected static file host for the private build.

## How it works

The HTTPS login page contacts only the Worker. After authentication the Worker checks a signed cookie before serving each file. The browser also verifies access before starting feeds and again every minute while visible and on tab return. Binance Spot and Kraken Spot provide venue prices. Gold API provides metal spot quotes per troy ounce, refreshed approximately every 30 seconds. Regional access, network availability and provider terms apply. No trading permissions are needed.

Sign out with the exit icon in the dashboard header. Exit full screen first if the header is hidden. Signing out clears the session cookie and notifies open tabs of the same origin. Use a trusted device. Local drawings and preferences remain after sign-out and may be readable by others using the same browser profile. Do not enter sensitive notes.

## Local development verification

Use Node 24, install locked dependencies with `npm ci`, run `npm run check`, then `npm run build:private`. The private browser build goes to `apps/web/dist-private`. Never serve that directory by itself. The Worker entry point is `apps/worker/src/private.ts`. The public health Worker is separate.

For isolated testing, use Wrangler 4.174.0 in local-only HTTPS mode on loopback with `wrangler.private.json`, a temporary test certificate and a disposable random password supplied through an ignored local env file. Keep test materials outside the repository. Do not connect to a Cloudflare account for local tests. Verify signed-out access to the root, script, stylesheet, logo and session endpoint. Verify a failed login, live data after successful login, expiry, sign-out across tabs and browser Back. Browser controls and chart features are covered by the regular regression suite.

## Separate approvals before hosting

1. Confirm the owner wants a separate Workers Free service and that the account is on Free, with the login rate limiter available at no charge. Stop if a paid upgrade or payment details are required. Do not change the existing Pages project or its build commands.
2. After explicit deployment approval, use the separate Worker configuration and private build together. Keep the asset binding and Worker-first routing enabled for every path. Keep version URLs disabled. Check that missing credentials leave the service locked. Never expose the assets through a second public route.
3. Only after separate secret approval, the owner should generate a unique random 40-character alphanumeric password in a password manager. In the Cloudflare dashboard open Workers & Pages, select the private Worker, then Settings → Variables and Secrets → Add. Choose **Secret** and use the name `DASHBOARD_PASSWORD`. Enter the generated value directly there. Keep it out of chat, screenshots, source control and browser build variables. Use a different password from the Cloudflare account.
4. After the authorized setup, verify HTTPS, access denial for direct asset requests, mobile layout, session expiration, live timestamps and sign-out on the hosted URL. Verify the public simulation remains separate. Disable the private route if the access checks fail. Confirm regional rights before enabling actual use.

[Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Worker-first assets](https://developers.cloudflare.com/workers/static-assets/binding/) · [Secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
