# 0005: CI/CD workflow design, image tagging and GitOps

- **Status:** Accepted (user approval, 2026-12-02)
- **Date:** 2026-12-02

## Context

The guide describes overlapping workflows: `ci.yml` (Step 7.2), unnamed publish and deploy workflows (Phase 8), and `build.yml` (Step 15.1). Part H places GitHub Actions (P9) before Trivy (P10), so a straight reading would publish images before any scanning exists.

## Decision

1. **Two workflows in each template:**
   - `.github/workflows/ci.yml` runs tests and validation (including a Docker build check) on pull requests. **It never publishes images.**
   - `.github/workflows/release.yml` runs on the protected `main` branch. In order: tests, Docker build, Trivy scan (CRITICAL/HIGH fail the run), GHCR publish (`ghcr.io/OWNER/<app>:<commit-sha>`), then a commit of the new SHA to `devops-deployments`. Production updates need approval through the GitHub Environment `production`.
2. **No publishing before scanning.** GHCR publishing is implemented only in P10, after the Trivy gate exists. Do not deploy an unscanned or failed image.
3. **Immutable tags.** Helm values and Argo CD always use the commit SHA. A `latest` tag may also be pushed as a convenience reference, but it is never deployed.
4. **GitOps.** CI changes only the `devops-deployments` repository, and Argo CD syncs the cluster. CI never applies to Kubernetes. Rollback is a Git revert.

## Consequences

- `build.yml` from the guide is replaced by `release.yml`.
- The credential `release.yml` uses to write to `devops-deployments` is decided in T-13.5 (PD-8).

## Alternatives rejected

- A single workflow for PRs and main. Rejected because it risks publishing from unreviewed branches.
- Push-based deployment (`kubectl` or `helm` from CI). Rejected because it contradicts guide Step 8.3.
