# Frequently Asked Questions (FAQ)

## Why is there no self-registration page?

This is a closed Internal Developer Platform. Accounts are provisioned by a platform Administrator so team memberships and roles are controlled from the start.

## Can I deploy directly to Kubernetes with `kubectl`?

No. Staging and production workloads are managed strictly via GitOps. Push changes via a Pull Request to your application repository; `release.yml` updates `devops-deployments`, and Argo CD syncs the cluster.

## Why can't I use `:latest` image tags?

Immutable commit-SHA tags (`ghcr.io/OWNER/<app>:<COMMIT_SHA>`) guarantee reproducibility, link every running pod directly to its Trivy scan and Git commit, and make GitOps rollbacks deterministic.

## How do I roll back a broken deployment?

Revert the latest commit in `devops-deployments` for the affected application and environment. Argo CD automatically detects the revert and redeploys the previous commit SHA.

## Why is Grafana on port `3001` locally instead of `3000`?

Port `3000` is reserved for the Node.js application (`customer-management`). Local port-forwarding maps Grafana to `3001` (`kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3001:80`).
