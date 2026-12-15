# Deployment

Origin configured. No secrets or hosting configured. The verification workflow has no deploy step.

The initial push and CI checks succeeded on ad951bf. Before v0.1.0 review data rights, free quotas and the tested build. Obtain provisioning and deployment approval. Use a manual workflow for an approved commit, rerun checks and publish apps/web/dist to the same Pages project. Deploy the Worker separately when needed. Disable automatic production publishing.

Verify HTTPS in a fresh session, record URL, commit and deployment ID, and retain the previous stable version. Obtain approval before rollback, tags or release publication.

For a separately approved simulated v0.1.0 preview, build with `npm run build:demo` and serve only apps/web/dist-demo. Keep the ordinary production output separate. No third-party feeds or credentials are needed for the preview.
