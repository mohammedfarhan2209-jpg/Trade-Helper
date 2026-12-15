# Deployment

Origin and Cloudflare Pages hosting configured. The verification workflow has no deploy step.

The initial push and CI checks succeeded on ad951bf. Before v0.1.0 review data rights, free quotas and the tested build. Obtain provisioning and deployment approval. Use a manual workflow for an approved commit, rerun checks and publish apps/web/dist to the same Pages project. Deploy the Worker separately when needed. Disable automatic production publishing.

Verify HTTPS in a fresh session, record URL, commit and deployment ID, and retain the previous stable version. Obtain approval before rollback, tags or release publication.

For a separately approved simulated v0.1.0 preview, build with `npm run build:demo` and serve only apps/web/dist-demo. Keep the ordinary production output separate. No third-party feeds or credentials are needed for the preview.

## First public preview

[Trade Helper](https://trade-helper.pages.dev/) serves simulated data from b979815, Cloudflare deployment ce93b103-a6b6-4989-b0dd-4cefcdccdb80. First deployment has no previous known stable rollback target. Retain this build for later recovery. Before pushing again confirm that Settings → Build → Branch control has automatic production publishing off and preview branches set to None.
