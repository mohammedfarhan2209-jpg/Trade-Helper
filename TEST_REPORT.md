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
