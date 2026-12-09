# CI/CD Guide

Every generated repository includes two GitHub Actions workflows under `.github/workflows/`.

## Pull Request pipeline (`ci.yml`)

Triggered on pull requests targeting `main` with read-only permissions (`contents: read`):

1. Checkout code (`actions/checkout@v4`).
2. Set up Node.js 22 or Python 3.12 and install dependencies.
3. Run unit tests (`npm test` or `pytest`).
4. Run a Docker build check.

`ci.yml` **never publishes images** and never modifies deployment configuration.

## Release pipeline (`release.yml`)

Triggered on pushes to the protected `main` branch (`contents: read`, `packages: write`):

1. Run unit tests.
2. Build the Docker image tagged with `${{ github.sha }}`.
3. Scan the image with Trivy (`CRITICAL,HIGH`, `exit-code: '1'`). Findings block publishing.
4. Publish `ghcr.io/OWNER/<app>:<sha>` to GHCR using `GITHUB_TOKEN`.
5. Commit the new image SHA to the staging values in `devops-deployments`.
6. Production promotion job: waits for required reviewer approval in the GitHub `production` Environment before updating production values.

## GitOps rule

CI never runs `kubectl` or `helm` against a Kubernetes cluster. Argo CD watches `devops-deployments` and reconciles the cluster state automatically. Rollbacks are performed by reverting the commit in `devops-deployments`.
