# Deployment

The owner authorizes automatic production publication of approved, tested updates. The GitHub integration returned HTTP 403 when creating the release ruleset. Confirm the following settings before another remote update.

- GitHub main protection requires a pull request and the GitHub Actions check `verify` on an up-to-date branch, with no bypass. A second reviewer is unnecessary for the single writer. This setting cannot enforce chat approval.
- Cloudflare Pages → Settings → Build → Branch control uses main with automatic production deployments enabled and preview branches set to None. Keep the v0.1.0 preview build command `npm run build:demo`, output `apps/web/dist-demo`, root at repository top and Node 24 until explicitly changing release mode.

## Release process

1. Test locally and obtain owner approval for the specific changes, feature branch push, pull request and merge. Do not push directly to main.
2. Verify the pull request is current and the GitHub Actions Verify workflow succeeded for the proposed revision. Inspect the diff and confirm it remains within the approved scope. Recheck if anything changes.
3. Merge only the approved, tested update. Cloudflare publishes main automatically without a separate deployment approval. No additional deployment token is needed.
4. Confirm the Cloudflare check for the merged commit and verify the public HTTPS site on desktop and mobile. Log release status, cost and rollback target. Separate approval is required for rollback, provider changes, tags or new infrastructure.

## First public preview

[Trade Helper](https://trade-helper.pages.dev/) serves simulated data from b979815, Cloudflare deployment ce93b103-a6b6-4989-b0dd-4cefcdccdb80. First deployment has no previous known stable rollback target. Retain this build for later recovery.

GitHub confirmed that main requires the `verify` check from GitHub Actions (app 15368) for everyone. Both that job and Cloudflare Pages succeeded on b979815. The branch summary does not confirm strict updates, review or bypass settings. Full protection details were unavailable (403). Cloudflare branch filters and an automatic deployment after a protected merge have yet to be verified.

## Public market dashboard · v0.2.0 candidate

Existing Cloudflare Pages settings stay unchanged. On Pages with CF_PAGES=1, build:demo selects the public entry in dist-demo for this revision. Local build:demo remains simulated. Verify with CF_PAGES=1 npm run build:demo and compare its output to npm run build:public. Keep b979815 as the rollback target. Revert via an approved PR or an approved Pages rollback.

## v0.2.0 public deployment · 2026-12-16

Cloudflare Pages published 18df898 as 78e952c1 at https://trade-helper.pages.dev/ after PR #1. The branch preview also deployed successfully. The previous simulated release at b979815 is the rollback target.
