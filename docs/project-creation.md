# Project Creation & Templates

Projects are created through the Developer Portal (**Projects → Create Project**) using standardized templates stored in `templates/`.

## Available templates

| Template key | Stack | Default port | Test command |
| --- | --- | --- | --- |
| `node-template` | Node.js + Express (JavaScript) | `3000` | `npm test` (Vitest + Supertest) |
| `python-template` | Python 3.12 + FastAPI + Uvicorn | `8001` | `pytest` |

Every generated service exposes:

- `GET /health` — used by Docker `HEALTHCHECK` and Kubernetes readiness/liveness probes.
- `GET /api/info` — returns service name, description, team, environment, version, and runtime.

## Naming rules

Project names must be 3–63 characters, lowercase letters, digits, and single hyphens only (for example `customer-management` or `inventory-management`). The same name is used for the GitHub repository, GHCR image, Helm release, and Kubernetes Deployment.

## Template placeholders

The project generator replaces the following `{{TOKEN}}` placeholders across template files:

- `{{PROJECT_NAME}}`
- `{{PROJECT_DESCRIPTION}}`
- `{{TEAM_NAME}}`
- `{{ENVIRONMENT}}`

GitHub Actions expressions (`${{ ... }}`) are preserved untouched.

## Creation job lifecycle

Project creation runs asynchronously (`POST /api/projects` returns `202 Accepted` with a `jobId`) through forward-only states:

`Pending` → `Generating` → `Creating repository` → `Pushing files` → `Completed` (or `Failed`).
