# Security

The Worker exposes only GET /health. There are no credentials, user accounts, market requests or analytics. Never store secrets in Vite settings, committed files or logs. Use approved Worker secrets for future private keys.

CI has read-only repository access. Review the lockfile and run npm audit before release. Require source allowlists, input validation, throttling, sanitized feed content and tested security headers before exposing provider routes.
