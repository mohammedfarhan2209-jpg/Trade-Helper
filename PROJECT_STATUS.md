# Project status

0.0.1 local foundation verified. Phase 1 complete. Six commits verified on GitHub through ad951bf. Phase 2 pushed through 8a9591e and verified by GitHub Actions. Dedicated v0.1.0 demo verified on GitHub through b979815. Cloudflare Pages preview deployed from b979815. The existing public Trade-Helper repository is configured as origin. [Public v0.1.0 simulated preview](https://trade-helper.pages.dev/). Automatic deployment of approved and tested updates authorized. GitHub protection now applies to everyone. GitHub confirmed the required verify check. Cloudflare branch controls remain unconfirmed. Phase 3 development feeds and Phase 4 indicators are implemented. Binance Spot integrated locally for crypto. Public display rights for exchange feeds remain unresolved. See TEST_REPORT.md and APPROVAL_LOG.md.

## Roadmap

- Phase 2 dashboard and chart interface → v0.1.0
- Phases 3–4 approved market feeds, intervals, EMAs and volume → v0.2.0
- Phase 5 basic drawings → v0.3.0
- Phase 6 removed. Keep later numbering for continuity.
- Phases 7–8 calendar, countdowns, news, watchlist and preferences → v0.4.0
- Phases 9–10 performance, security and regression testing → v0.5.0
- Phase 11 production verification → v1.0.0

Revised initial effort estimate is 132–232 engineering hours including Phase 1. Each phase and update needs approval. Approved updates may deploy automatically after tests pass.

Phase 3 research found a quote-only route for both metals and a local venue-specific route for both forex pairs. See API_PROVIDERS.md. Owner approved both routes. Local markets mode now supports the two spot quotes and both Kraken charts. The public demo remains unchanged.

Phase 4 adds EMAs and traded volume to all eight intervals when history permits. The v0.2.0 live publication remains pending exchange display clearance and release approval. A simulated indicator preview is an alternative for separate review. No public release is part of the feature branch push.

Phases 3 and 4 were verified on the remote feat/market-data branch at 18a13d2. Phase 5 basic drawings are implemented and tested locally on feat/basic-drawings. Production remains the v0.1.0 simulation. No release tag was created.

## Public market dashboard · v0.2.0 candidate

Public work branches from Phase 5, including Phase 3–4 history. Private dashboard remains on feat/private-dashboard. The new entry point uses provider charts and separate metal quotes. Phase 6 remains removed. Release status depends on GitHub and Pages checks.

## v0.2.0 public deployment · 2026-12-16

[Trade Helper](https://trade-helper.pages.dev/) is public at 18df898 via PR #1. Private work remains on feat/private-dashboard at 1a49c8f. Phase 7 requires separate approval.

## Phase 7 · Calendar and countdowns

Local calendar covers 48 selected entries including four published figures and 44 scheduled events at review. The static schedule requires periodic review. Other pending work includes additional result coverage, news, saved watchlists, preferences, performance, security, regression testing and handover. Current public scope assumes TradingView remains embedded and the separate local drawing editor stays separate.

Remaining work estimate from the start of Phase 7 is 45–75 engineering hours, including 10–16 for the calendar, 15–25 for Phase 8, 15–25 for Phases 9–10 and 5–9 for Phase 11. Timing depends on free provider availability and approvals.

## Phase 8 · Watchlist, news and preferences

The branch includes the Phase 7 calendar. Phase 8 adds saved favorites, market quotes, official releases, instrument news, light mode, chart defaults and privacy information. Release candidate for the combined v0.4.0 milestone. The v0.2.0 deployment at 18df898 remains the rollback target.
