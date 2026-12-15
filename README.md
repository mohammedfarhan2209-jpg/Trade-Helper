# Trade Helper

A browser-based market analysis project. Explore a development dashboard for 50 crypto assets, two metals and two currency pairs. All prices and candles are simulated locally in development. The production build shows an unavailable state until a provider is approved.

![Desktop with simulated BTC/USDT candles](docs/desktop.png)

[Phone layout with simulated data](docs/phone.png)

Press `/` to find an instrument. Use the star to change the session watchlist. Scroll to zoom, drag to pan and use Reset view to return to the latest bar. All chart timestamps use UTC.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and visit the local URL printed by Vite. No API configuration or credentials are needed. The web app runs independently of the Worker.

## Verification

Run `npm run check` for ESLint, Vitest, strict TypeScript and a Vite production build. Run `npm audit` to check known dependency advisories. Static output goes to apps/web/dist.

Install the test browser with `npx playwright install --only-shell chromium`, then run `npm run test:browser` for development, production and preview tests on ports 5173, 4174 and 4175. Run `npm run build:demo` for the labelled static preview in `apps/web/dist-demo`.

## Project guide

- [Architecture](ARCHITECTURE.md) covers the frontend, Worker and chart engine.
- [Status](PROJECT_STATUS.md) tracks milestones and [limitations](KNOWN_LIMITATIONS.md).
- [Deployment](DEPLOYMENT.md) describes release approvals. [Open the public simulated preview](https://trade-helper.pages.dev/).
- [Provider review](API_PROVIDERS.md) records data restrictions.

Trade Helper provides analysis tools only. It does not execute trades, guarantee returns or provide personalized investment recommendations.
