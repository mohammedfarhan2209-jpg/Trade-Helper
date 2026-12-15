# Deployment

No remote, secrets or hosting configured. The verification workflow has no deploy step.

After separate approvals for GitHub access, repository creation and push, verify the remote commit and CI results. Before v0.1.0 review data rights, free quotas and the tested build. Obtain provisioning and deployment approval. Use a manual workflow for an approved commit, rerun checks and publish apps/web/dist to the same Pages project. Deploy the Worker separately when needed. Disable automatic production publishing.

Verify HTTPS in a fresh session, record URL, commit and deployment ID, and retain the previous stable version. Obtain approval before rollback, tags or release publication.
