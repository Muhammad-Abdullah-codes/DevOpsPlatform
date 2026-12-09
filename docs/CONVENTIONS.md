# Conventions

These are the rules that a linter cannot enforce. Names, ports and namespaces are defined in `docs/ARCHITECTURE.md` §5, §7 and §8; do not redefine them here.

## 1. General

- **Commands** are given for Windows PowerShell (e.g. `Invoke-RestMethod`, `Remove-Item`, `$env:VAR`). Do not give bash-only commands to the user.
- **Paths** are relative to the repo root `D:\DevOpsPlatform`. Do not create projects elsewhere.
- **New folders** are created only when a task needs them. No empty placeholder files for future code.
- **Dependencies** must be listed by the guide or approved through an ADR. Pin the version and record it in `docs/ARCHITECTURE.md` §2.
- **Commit messages:** `T-<P>.<n>: <short summary>` (for example `T-2.3: add Express server and health endpoint`). Use `docs: ...` for documentation-only changes and `chore: ...` for tooling.
- **Never commit** `.env`, private keys (`*.pem`, `*.key`), tokens, Terraform state or `*.tfvars` that hold secrets. Keep `.env.example` in sync with every variable that is used.

## 2. Backend (`backend/`)

- **Structure** (guide Steps 4.2 and Part A): `src/config/`, `src/controllers/`, `src/middleware/`, `src/models/`, `src/routes/`, `src/services/`, `src/utils/`.
  - `src/app.ts` builds and exports the Express app.
  - `src/server.ts` only calls `app.listen(5000)`. This split lets Supertest import the app without starting the server.
- **Files named by the guide:**
  - `src/config/database.ts`
  - `src/controllers/authController.ts`
  - `src/middleware/authorize.ts`
  - `src/services/projectGenerator.ts`
  - `src/services/projectCreationService.ts`
  - `src/services/githubService.ts`, with `createRepository()`, `pushProjectFiles()`, `getRepository()`, `getWorkflowStatus()`, `getRepositoryBranches()`
- **Layering:** routes, then controllers (zod validation), then services, then models/DB. There is no SQL outside services and models.
- **Request pipeline:** `helmet()`, then `cors({ origin: FRONTEND_URL })`, then `express.json()`, then the rate limiter, then routes, then the 404 handler, then the error handler.
- **Auth chain** on protected routes: `authenticate` (loads the user from the DB), then the platform-role check for Admin-only routes, then the team-context check. The team-context check reads the caller's current `membership_role` for the resource's owning team from the DB. Never authorise from a role stored in the JWT alone. See `docs/API.md` §1 and ADR 0007.
- **Errors:** use the JSON shapes in `docs/API.md` §2. Never return raw exceptions or stack traces.
- **TypeScript naming:** camelCase for functions and variables, PascalCase for types. File names follow the guide (camelCase `.ts`).
- **Database naming:** snake_case tables and columns, plural table names (as in `docs/DATA_MODEL.md`). Use parameterised queries only.

## 3. Frontend (`frontend/`)

- **Folders:** `src/components/`, `src/pages/`, `src/layouts/`, `src/services/`, `src/context/` (Step 3.2).
- **Pages:** one PascalCase `.tsx` file per page, as listed in `docs/ARCHITECTURE.md` §6.
- **HTTP:** only through `src/services/api.ts` (Axios, `baseURL: "http://localhost:5000/api"`).
- **Authentication state** lives in `src/context/`. Storage is decided under PD-2 in T-4.6.
- **Icons:** `lucide-react` only. **Routing:** `react-router-dom` only.

## 4. Templates (`templates/`)

- **Node template:** the same split as the backend.
  - `src/app.js` creates and exports the Express app (`GET /health`, `GET /api/info`) and **never calls `listen`**.
  - `src/server.js` imports `app.js` and listens on `process.env.PORT`, defaulting to 3000.
  - `tests/health.test.js` uses Supertest on the imported app, so tests never open a port.
- **Python template:** FastAPI app in `app/main.py`, served by Uvicorn on port 8001. It exposes `GET /health` and `GET /api/info`. Tests live in `tests/` (pytest).
- **Each template holds** its own `Dockerfile`, `.dockerignore`, `README.md`, `.github/workflows/ci.yml` and `.github/workflows/release.yml`. These are the only copies; there is no top-level `docker/` or `github-actions/` folder.
- **Placeholders** that the project generator replaces use `{{TOKEN}}` syntax (ADR 0011, PD-4):
  - `{{PROJECT_NAME}}` — project and repository slug (e.g. `customer-management`)
  - `{{PROJECT_DESCRIPTION}}` — human-readable description
  - `{{TEAM_NAME}}` — owning team name (e.g. `Alpha Development Team`)
  - `{{ENVIRONMENT}}` — initial target environment (e.g. `staging`)
  - Note: GitHub Actions `${{ ... }}` expressions are preserved and never treated as template placeholders.

## 5. Docker

- **Base image:** a supported Node.js LTS or Python image, pinned to a specific version (never `:latest`).
- **Every image** runs as a non-root user, installs production dependencies only, `EXPOSE`s the app port (3000 or 8001) and has a `HEALTHCHECK` against `/health`.
- **Local test tags:** `customer-management:local` and `inventory-management:local`, used only for manual checks in P8 to P11.
- **Registry tags:** `ghcr.io/OWNER/<app>:<commit-sha>`. Helm and Argo CD use only the SHA. A `latest` tag may also be pushed but is never deployed.

## 6. GitHub Actions

- **Workflow names:** `ci.yml` runs on pull requests and never publishes. `release.yml` runs on the protected `main` branch; its order is test, build, Trivy, publish, update the deployments repo.
- **Third-party actions** are pinned to a release tag or commit SHA. The Trivy action is pinned to a verified release or commit SHA (Step 16.3).
- **Least-privilege `permissions:`** For example, `contents: read` and `packages: write` for publishing. Use `GITHUB_TOKEN` for GHCR.
- **Secrets** come from GitHub Secrets or Environments and are never written into the workflow files.

## 7. Kubernetes, Helm, Argo CD

- **Every Deployment** sets resource requests and limits, readiness and liveness probes on `/health`, and secret references (never inline secret values).
- **One chart, `helm/application`.** App-specific settings live in values files. `values-staging.yaml` and `values-production.yaml` hold the environment defaults.
- **Local use of `kubectl apply` and `helm install`** against kind is allowed in P11 and P12. From P13 on, the staging and production apps change only through Git and Argo CD. CI never runs `kubectl` or `helm` against a cluster.
- **Argo CD Application manifests** live in `argocd/applications/` and are named `<app>-<env>`.

## 8. Terraform and AWS

- **Layout:** modules in `terraform/modules/{network,security,eks}` and root configs in `terraform/environments/{staging,production}`.
- **Before every apply:** run `terraform init`, `terraform validate` and `terraform plan`. Show the plan to the user. `terraform apply` and `terraform destroy` run **only after the user explicitly approves** each one.
- **After AWS work,** remind the user to destroy the infrastructure and to check for leftover billable resources (EKS, node groups, NAT gateways, load balancers, EBS volumes).

## 9. Documentation

- **Specs** live in `docs/`. Design decisions go in `docs/decisions/NNNN-title.md` (see ADR 0001).
- **Portal pages (P17)** also live in `docs/`, served by the root `mkdocs.yml`.
- **Doc changes** go in the same commit as the code change they describe.
