# Trade Helper

A browser-based market analysis project. The local foundation shows data availability and includes a provider-independent list of 50 crypto assets, two spot metals and two forex pairs. No charts or feeds are active yet.

## Local setup

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and visit the local URL printed by Vite. No API configuration or credentials are needed. The web app runs independently of the Worker.

## Verification

Run `npm run check` for ESLint, Vitest, strict TypeScript and a Vite production build. Run `npm audit` to check known dependency advisories. Static output goes to apps/web/dist.

## Project guide

- [Architecture](ARCHITECTURE.md) covers the frontend, Worker and planned chart engine.
- [Status](PROJECT_STATUS.md) tracks milestones and [limitations](KNOWN_LIMITATIONS.md).
- [Deployment](DEPLOYMENT.md) describes release approvals. Screenshots and the public URL will follow a verified interface and release.
- [Provider review](API_PROVIDERS.md) records data restrictions.

Trade Helper provides analysis tools only. It does not execute trades, guarantee returns or provide personalized investment recommendations.
