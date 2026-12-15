# Architecture

One npm project contains a Vite, React and Tailwind frontend under apps/web, a Hono Worker under apps/worker and provider-independent instrument identities under packages/instruments. TypeScript checks all three.

Future phases add Lightweight Charts with its required notice and link, basic Canvas primitives, browser IndexedDB for drawings and local preferences. Approved feeds must supply source, quote currency, as-of time, freshness and supported intervals. Use one active chart stream. Bound requests and cache permitted responses using Workers KV only after provisioning approval.

Keep credentials on the Worker. Timer updates and EMA calculations run locally. No account or server database is planned.
