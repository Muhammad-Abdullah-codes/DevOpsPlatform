# Docker Guide

Each application template contains its own `Dockerfile` and `.dockerignore` so every generated repository is container-ready from day one.

## Container standards

- **Pinned base images:** always pin a specific Node.js LTS or Python version (never `:latest`).
- **Non-root execution:** containers run under an unprivileged application user.
- **Production dependencies only:** dev and test dependencies are excluded from the runtime image.
- **Exposed ports:** `3000` for Node.js applications, `8001` for Python applications.
- **Health checks:** every `Dockerfile` defines a `HEALTHCHECK` targeting `/health`.

## Local build and verification

Build and run the Node.js template locally:

```powershell
docker build -t customer-management:local ./templates/node-template
docker run -d -p 3000:3000 --name customer-management customer-management:local
Invoke-RestMethod http://localhost:3000/health
```

Build and run the Python template locally:

```powershell
docker build -t inventory-management:local ./templates/python-template
docker run -d -p 8001:8001 --name inventory-management inventory-management:local
Invoke-RestMethod http://localhost:8001/health
```

## Registry tags

Published images in GHCR are tagged with the Git commit SHA:

- `ghcr.io/OWNER/customer-management:<COMMIT_SHA>`
- `ghcr.io/OWNER/inventory-management:<COMMIT_SHA>`

Helm values and Argo CD never reference `latest`.
