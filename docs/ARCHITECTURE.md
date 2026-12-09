# Architecture

Source: guide Part A, Steps 2.1-2.3, Phases 6-13, Stages 13-21, Part H §2. The approved corrections to the guide are recorded in `docs/decisions/0003-guide-corrections.md` to `0006-local-first-and-aws-lifecycle.md`.

## 1. Overview

```
            +------------------------------------------------------+
 Browser -> | Developer Portal  React + TypeScript (Vite) :5173    |
            +---------------------------+--------------------------+
                                        | REST /api (JWT)
            +---------------------------v--------------------------+
            | Platform Backend  Node.js + Express + TS     :5000   |
            | auth/RBAC . teams . project generator . GitHub App   |
            +------+------------------+-------------------+--------+
                   |                  |                   |
          PostgreSQL :5432      GitHub REST API     (reads status from
          (Docker Compose)      repos + files       GitHub / Argo CD / K8s,
                                      |              see PD-9)
                                      v
            Application repo (from template) --push/PR--> GitHub Actions
              ci.yml      : PR -> install, test, build check (no publish)
              release.yml : main -> test -> docker build -> Trivy (block
                            CRITICAL/HIGH) -> push GHCR :<sha> -> commit
                            new SHA to devops-deployments
                                      |
                                      v
            devops-deployments repo (Helm values) <--watch-- Argo CD (argocd ns)
                                                              | sync
                                                              v
            Kubernetes (kind locally / EKS on AWS)
              alpha-staging  beta-staging  alpha-production  beta-production
              monitoring: Prometheus, Grafana, Alertmanager, Loki, Alloy
```

This is the application creation flow (guide Step 2.1):

1. Login.
2. Select Team.
3. Create Project.
4. Select Template.
5. Backend Generates Project.
6. Create GitHub Repository.
7. Push Project Files.
8. GitHub Actions.
9. Run Tests.
10. Build Docker Image.
11. Trivy Security Scan.
12. Push Image to GHCR.
13. Update Deployment Configuration.
14. Argo CD.
15. Kubernetes Deployment.
16. Monitoring and Logging.

## 2. Technology stack

Versions are not given by the guide. Each version is **pinned and recorded here by the task that first installs the tool** (pending decision PD-1). Never upgrade a pinned version without approval.

| Layer | Technology (guide) | Pinned version |
| --- | --- | --- |
| Portal | React + TypeScript, Vite (`react-ts` template), React Router, Axios, Lucide (`lucide-react`) | React `19.3.1`, TypeScript `7.0.2`, Vite `8.4.2`, `react-router-dom` `7.18.7`, `axios` `1.22.0`, `lucide-react` `1.89.0` |
| Backend | Node.js, Express, TypeScript, `tsx`, `nodemon`, `pg`, `bcrypt`, `jsonwebtoken`, `zod`, `helmet`, `express-rate-limit`, `cors`, `dotenv`, `axios`, `simple-git` | Node.js `v22.22.2`, Express `5.3.0`, TypeScript `7.0.2`, `tsx` `4.23.15`, `nodemon` `3.1.14`, `pg` `8.23.1`, `bcrypt` `6.0.0`, `jsonwebtoken` `9.0.3`, `zod` `4.6.7`, `helmet` `9.0.0`, `express-rate-limit` `8.7.5`, `cors` `2.8.6`, `dotenv` `18.0.10`, `axios` `1.22.0`, `simple-git` `4.3.0` |
| Database | PostgreSQL (Docker Compose, named volume) | `postgres:16.8-alpine` (T-3.1) |
| Tests | Vitest, Supertest, React Testing Library, pytest | Vitest `5.1.2`, Supertest `7.3.2`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, `jsdom` `31.0.1`, pytest `9.2.0` |
| Templates | Node.js + Express (JavaScript); Python + FastAPI | Node.js `v22.22.2` + Express `5.3.0` (T-6.1); Python `3.12.10` + FastAPI `0.166.0` + Uvicorn `0.56.0` (T-6.2, ADR 0010) |
| Containers | Docker Desktop, Dockerfiles inside each template | Docker `29.8.0`, Node base `node:22.14.0-alpine` (T-8.1), Python base `python:3.12.9-slim` (T-8.2) |
| CI/CD | GitHub Actions (`ci.yml`, `release.yml`), GHCR, Trivy (`aquasecurity/trivy-action` pinned to a release or commit SHA) | `actions/checkout@v4`, `actions/setup-node@v4` (T-9.1), `actions/setup-python@v5` (T-9.2), local Trivy `0.77.0` (T-10.1); Trivy action set in T-10.2 |
| Kubernetes | kind (local), Amazon EKS (cloud), kubectl, Helm | `kubectl` `v1.36.1`, `kind` `v0.33.0`, `helm` `v4.3.3`, node image `kindest/node:v1.37.0` (T-11.1, ADR 0014) |
| GitOps | Argo CD | Argo CD `v2.14.11` (T-13.2) |
| IaC / cloud | Terraform, AWS CLI, AWS (VPC, IAM, EKS) | set in T-14.2 |
| Observability | `kube-prometheus-stack` (Prometheus, Grafana, Alertmanager), Loki, Grafana Alloy | `kube-prometheus-stack` chart `94.6.0` (T-15.1); Loki & Alloy set in T-15.6 |
| Docs | MkDocs + Material theme (`mkdocs-material`, in `docs-venv`) | `mkdocs` `1.6.1`, `mkdocs-material` `9.8.2` (Python `3.12.10` in `docs-venv`, T-17.3) |
| GitHub integration | GitHub App (installation tokens), GitHub REST API | T-7.1 |

## 3. Components and responsibilities

- **Developer portal (`frontend/`)**: the UI for every platform feature (pages in §6). It talks only to the backend API. Role-based UI is cosmetic; the backend enforces permissions.
- **Platform backend (`backend/`)**: authentication (bcrypt, JWT), authorisation (the platform role, plus the team role read from current membership in the DB; ADR 0007), users, teams and members, the project generator (`services/projectGenerator.ts`), project creation jobs (`services/projectCreationService.ts`), the GitHub integration (`services/githubService.ts`), deployment and security-scan views, and audit logging.
- **Database (`database/schema.sql`)**: PostgreSQL schema with 11 tables (see `docs/DATA_MODEL.md`). Runs in Docker Compose locally (`docker-compose.yml` at the repo root).
- **Templates (`templates/node-template`, `templates/python-template`)**: the single source of truth for everything a generated application repository contains: source, tests, `Dockerfile`, `.dockerignore`, `README.md`, `.github/workflows/ci.yml` and `.github/workflows/release.yml` (ADR 0003).
- **Helm chart (`helm/application`)**: one reusable chart for both applications. Values select the image, port, replicas, resources and probes. `values-staging.yaml` and `values-production.yaml` hold per-environment defaults.
- **Deployment repository (`devops-deployments`, a separate GitHub repo)**: Helm values per application and environment, including the image SHA. CI commits here; Argo CD reads from here.
- **Argo CD (`argocd/`)**: the Application manifests that sync `devops-deployments` to the cluster (automated sync, prune, self-heal).
- **Kubernetes (`kubernetes/`)**: namespace manifests, Kubernetes RBAC (ServiceAccounts, Roles, RoleBindings), and the raw manifests used before Helm (P11).
- **Terraform (`terraform/`)**: the `network`, `security` and `eks` modules, plus `environments/staging` and `environments/production`.
- **Monitoring (`monitoring/`)**: Prometheus rules (`prometheus/`), Grafana dashboards (`grafana/`), Loki and Alloy configuration (`loki/`).
- **Security (`security/trivy/`)**: the Trivy policy and configuration (CRITICAL/HIGH block; MEDIUM/LOW report).
- **Docs (`docs/`)**: project specs (this folder) and, from P17, the MkDocs portal pages served by the root `mkdocs.yml` (ADR 0003).

## 4. Folder structure

The structure now (✓ = exists) and its planned contents. Create sub-folders and files only when a task needs them.

```
D:\DevOpsPlatform
├── CLAUDE.md                     ✓ instructions for Claude Code
├── README.md                     ✓
├── .gitignore  .env.example      ✓
├── DevOps-Platform-Implementation-Guide.md   ✓ original guide (do not modify)
├── .claude/                      ✓ settings.json, rules/, skills/, agents/
├── docker-compose.yml            (T-3.1) PostgreSQL service + named volume
├── mkdocs.yml                    (T-17.3) MkDocs Material, docs_dir = docs
├── frontend/                     ✓ (empty) -> Vite app, src/{components,pages,layouts,services,context}
├── backend/                      ✓ (empty) -> src/{config,controllers,middleware,models,routes,services,utils}, app.ts, server.ts
├── database/                     ✓ (empty) -> schema.sql (T-3.3)
├── templates/
│   ├── node-template/            ✓ (empty) -> src/app.js (exports app), src/server.js (listens on 3000), tests/health.test.js, package.json, Dockerfile, .dockerignore, README.md, .github/workflows/{ci,release}.yml
│   └── python-template/          ✓ (empty) -> app/main.py, tests/test_health.py, requirements.txt, Dockerfile, .dockerignore, README.md, .github/workflows/{ci,release}.yml
├── terraform/
│   ├── modules/                  ✓ (empty) -> network/, security/, eks/
│   └── environments/             ✓ (empty) -> staging/, production/
├── kubernetes/                   ✓ (empty) -> namespaces, RBAC, pre-Helm manifests
├── helm/application/
│   ├── Chart.yaml  values.yaml  values-staging.yaml  values-production.yaml
│   └── templates/                ✓ (empty) -> deployment.yaml, service.yaml, configmap.yaml
├── argocd/                       ✓ (empty) -> applications/
├── monitoring/
│   ├── prometheus/  grafana/  loki/   ✓ (empty)
├── security/trivy/               ✓ (empty)
└── docs/                         ✓ specs, decisions/, plans/, reference/required-files.md (archived setup checklist; do not modify) (+ portal pages from P17)
```

There is no top-level `docker/` or `github-actions/` folder; Dockerfiles and workflows live in the templates (ADR 0003). The platform's own Dockerfiles and workflows are added only if PD-14 chooses Option B (T-16.11). They would be `frontend/Dockerfile`, `backend/Dockerfile` and `.github/workflows/` at the repo root.

## 5. Ports (ADR 0003)

| Service | Port | Notes |
| --- | --- | --- |
| React portal (Vite dev server) | 5173 | `FRONTEND_URL=http://localhost:5173` |
| Platform backend | 5000 | Axios base URL `http://localhost:5000/api` |
| Node.js application (`customer-management`) | 3000 | Container port and Helm `service.port` |
| Python application (`inventory-management`) | 8001 | Uvicorn, container, Helm and probes |
| PostgreSQL | 5432 | Docker Compose |
| Grafana (local port-forward) | 3001 | `kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3001:80` |
| Argo CD (local port-forward) | 8080 | `kubectl port-forward svc/argocd-server -n argocd 8080:443` -> https://localhost:8080 |
| MkDocs (`mkdocs serve`) | 8000 | http://127.0.0.1:8000 |

## 6. Frontend pages

| Page file (`frontend/src/pages/`) | Purpose | Guide | Built in |
| --- | --- | --- | --- |
| `Login.tsx` | Login screen | 3.3 | T-1.5 (shell), T-4.6 |
| `Dashboard.tsx` | Totals, deployments, recent activity | 3.4, 22.6 | T-1.6, T-5.6, T-16.8 |
| `Teams.tsx` | Team list and creation | 3.3 | T-5.5 |
| `TeamMembers.tsx` | Members of one team: add and remove | Approved addition | T-5.5 |
| `Projects.tsx` | Project list | 3.3 | T-7.6 |
| `CreateProject.tsx` | Project creation form and template selection | 5.3, 14.3 | T-6.5, T-7.5 |
| `ProjectDetails.tsx` | Repository, branch, latest commit, CI status | 13.4 | T-7.6, T-9.5 |
| `Deployments.tsx` | Deployment list | 3.3 | T-13.7 |
| `DeploymentDetails.tsx` | App, team, image SHA, environment, status, time, Argo CD sync | 17.5 | T-13.7 |
| `Security.tsx` | Trivy scan results | 16.5 | T-10.7 |
| `Monitoring.tsx` | Links to Grafana dashboards | 3.3 | T-15.8 |
| `Users.tsx` | User administration (Admin) | 3.3 | T-5.4 |
| `Documentation.tsx` | Link to the documentation portal | 3.3 | T-17.6 |

The sidebar follows guide Step 3.5, with Security added:

- Dashboard
- Teams
- Projects
  - All Projects
  - Create Project
- Deployments
- Security
- Monitoring
- Documentation
- Administration
  - Users

Team Members, Project Details and Deployment Details are reached from their list pages.

## 7. Naming (ADR 0003)

| Thing | Alpha | Beta |
| --- | --- | --- |
| Application / GitHub repo / DB `projects.name` | `customer-management` | `inventory-management` |
| GHCR image | `ghcr.io/OWNER/customer-management:COMMIT_SHA` | `ghcr.io/OWNER/inventory-management:COMMIT_SHA` |
| Local test image (P8 to P11 only) | `customer-management:local` | `inventory-management:local` |
| Helm release / Kubernetes Deployment | `customer-management` | `inventory-management` |
| Argo CD Applications | `customer-management-staging`, `customer-management-production` | `inventory-management-staging`, `inventory-management-production` |

Other names:
- Platform repo: `devops-platform`.
- Deployment config repo: `devops-deployments`.
- Database: `devops_platform`.
- Platform roles (`users.platform_role`): `Admin`, `User`. Team roles (`team_members.membership_role`): `Team Lead`, `Developer` (ADR 0007).
- Teams: `Alpha Development Team`, `Beta Development Team`.
- `OWNER` is the GitHub account or organisation (PD-5).

## 8. Kubernetes namespaces (ADR 0003)

| Namespace | Contents | Created in |
| --- | --- | --- |
| `devops-system` | Platform components (only if PD-14 chooses Option B) | T-11.2 |
| `argocd` | Argo CD | T-13.2 |
| `monitoring` | kube-prometheus-stack, Loki, Alloy | T-15.1 |
| `alpha-staging` | `customer-management` staging | T-11.2 |
| `beta-staging` | `inventory-management` staging | T-11.2 |
| `alpha-production` | `customer-management` production | T-16.3 |
| `beta-production` | `inventory-management` production | T-16.3 |

No `team-alpha`, `team-beta`, `staging` or `production` namespaces are created.

## 9. CI/CD and GitOps (ADR 0005)

**`ci.yml`** (in each template; runs on pull requests):
- Checkout, set up Node.js or Python, install dependencies, run the tests (Vitest or pytest).
- Docker build check.
- **Never publishes images or touches deployment configuration.**

**`release.yml`** (in each template; runs on push to the protected `main` branch). Its permissions are `contents: read` and `packages: write`, using `GITHUB_TOKEN` for GHCR. The steps, in order:
1. Run the tests.
2. `docker build`, tagging the image with `${{ github.sha }}`.
3. Trivy scan with `severity: CRITICAL,HIGH` and `exit-code: '1'`. The pipeline stops here on findings.
4. Push `ghcr.io/OWNER/<app>:<sha>` to GHCR.
5. Commit the new SHA to the staging values in `devops-deployments` (credential: PD-8).
6. Production job: runs in the GitHub Environment `production` with a required reviewer. After approval it commits the same SHA to the production values.

Argo CD detects the commit and syncs; Kubernetes rolls out.

Rules:
- CI never runs `kubectl` or `helm` against a cluster.
- An image that failed its tests or Trivy, or was never scanned, is never published or deployed.
- Helm values and Argo CD always reference the commit SHA. `latest` may be pushed as a convenience tag but is never deployed.
- Rollback = revert the commit in `devops-deployments` (Step 23.5).

Trivy policy (Step 16.4):

| Severity | Action |
| --- | --- |
| CRITICAL | Block publishing |
| HIGH | Block publishing |
| MEDIUM | Report |
| LOW | Report |

## 10. Environments (Stage 21)

| | Staging | Production |
| --- | --- | --- |
| Namespaces | `alpha-staging`, `beta-staging` | `alpha-production`, `beta-production` |
| Helm values | `values-staging.yaml`: smaller replica count, lower resources | `values-production.yaml`: higher availability, resource limits |
| Release | Automatic after CI and Trivy pass | Approval via GitHub Environment `production`; protected branch |
| Argo CD apps | `<app>-staging` | `<app>-production` |

## 11. Cross-cutting concerns

- **Authentication**: login with email and password. bcrypt hashes. A signed JWT is sent as `Authorization: Bearer <token>`. No public registration. The first Admin comes from the seed procedure (T-4.1, ADR 0004).
  - The JWT identifies the user. On every request the backend loads the user from the DB (active status, platform role, and the token version if PD-2 chooses it).
  - **Logout (PD-2, proposed ADR 0008):** client-side token removal alone does not invalidate a token. The recommendation is short-lived tokens plus server-side revocation through `users.token_version`, so a reused token gets 401.
- **Authorisation (ADR 0004, ADR 0007)**:
  - `authenticate` (401).
  - The platform-role check in `middleware/authorize.ts` for Admin-only operations (403).
  - The team-context check: find the resource's owning team and read the caller's **current** `team_members.membership_role` for that team from the DB (403 if not a member, or the wrong team role).
  - Admin bypasses the team check.
  - The JWT is never the only source of a role. This applies to every protected route from P4 onwards.
- **Kubernetes RBAC**: a ServiceAccount, Role and RoleBinding per team namespace. No cluster-admin for developers (T-16.2).
- **Secrets**: environment variables only.
  - `backend/.env` holds the backend variables; the root `.env` holds the Docker Compose variables. Both are gitignored, and both are documented in the root `.env.example`.
  - The GitHub App private key (`backend/private-key.pem`) is gitignored and denied to Claude.
  - The Terraform state and `*.tfvars` files are gitignored.
- **Audit**: security-relevant actions go to `audit_logs`.
- **Logging and metrics**: applications log to stdout. Alloy ships the logs to Loki, and Prometheus scrapes the metrics.

## 12. Pending decisions (implementation-dependent)

Each item is decided at the named task, then recorded here and in an ADR if it is significant.

| ID | Decision | Decide at |
| --- | --- | --- |
| PD-1 | Exact versions of every tool, image, chart and library (Node.js LTS, Python, PostgreSQL image, kind node image, Helm charts, Argo CD, Trivy action SHA) | The task that installs each |
| PD-2 | **Token lifetime and logout behaviour** (decide at the start of T-4.2, before any auth code; record in ADR 0008). **Client-side removal** (the portal deletes the token) does not invalidate it: a copied token works until it expires. **Server-side revocation** rejects it after logout. **Recommended:** a short lifetime plus `users.token_version`, bumped on logout and checked on every request. T-4.3 tests the reuse of a logged-out token. Where the frontend keeps the token is decided in T-4.6. | T-4.2, T-4.6 |
| PD-3 | Exact Admin seed mechanism (script, inputs, how the password is supplied without being stored) | T-4.1 |
| PD-4 | Template placeholder syntax and the placeholders used | T-6.3 |
| PD-5 | GitHub `OWNER` (personal account or organisation), default repo visibility, and the App's minimum permissions (see T-7.1; installation tokens creating repos probably require an organisation owner) | T-7.1 |
| PD-6 | GHCR package visibility, or an imagePullSecret for kind and EKS | T-11.3 |
| PD-7 | `devops-deployments` layout (guide Step 17.1 keeps `<app>/values.yaml` plus `environments/staging`, `environments/production`) and how Argo CD gets the chart (from `devops-platform/helm/application` or a copy) | T-13.1 |
| PD-8 | Credential that `release.yml` uses to write to `devops-deployments` (deploy key or GitHub App token) | T-13.5 |
| PD-9 | How the backend obtains scan results and deployment status. CI cannot call a backend on localhost. **Intended direction (pull, no inbound endpoint):** `release.yml` uploads the Trivy JSON report and a small summary as a workflow artifact. The backend uses its GitHub App installation token (Actions: read) over HTTPS to list `release.yml` runs of the project's repo, then downloads and validates the summary. Validation means: the repo belongs to the project, the run is from `main`, and the commit SHA matches. It stores counts, versions, digest and references in `security_scans` (DATA_MODEL §7). Deployment status is read from Argo CD or Kubernetes with a read-only credential. The token never leaves the backend. | T-10.6, T-13.7 |
| PD-10 | Terraform state backend, AWS region, instance sizes, and one or two EKS clusters for staging and production | T-14.3, T-14.7 |
| PD-11 | Metrics instrumentation in the templates (requests and response times for the Application dashboard) | T-15.3 |
| PD-12 | Team-specific monitoring and logging (see §15). Distinguish **dashboard/folder visibility** from **data-source/query isolation**. Folders alone do not isolate data. | T-16.9 |
| PD-13 | Where the documentation is published (GitHub Pages or inside the platform) | T-17.6 |
| PD-14 | **Where the React portal, backend and PostgreSQL run in the final demo.** Option A: locally on the laptop (Docker Compose for PostgreSQL). Option B: containerised into `devops-system` on EKS. This needs an ADR in T-16.10; see §14. | T-16.10 |
| PD-15 | kind cluster name and config (e.g. port mappings) | T-11.1 |
| PD-16 | Schema change approach after the first `schema.sql` (re-create vs. migration files) | T-3.3 |
| PD-17 | Python version for the template and `docs-venv` | T-6.2 |
| PD-18 | Whether the Stage 22 demo reuses the repos created in T-7.7 or recreates them | T-16.7 |
| PD-19 | Loki deployment mode and chart values (namespace is fixed: `monitoring`) | T-15.6 |

## 13. Constraints and risks

- **AWS cost.** EKS, worker nodes, NAT gateways, load balancers and storage cost money while idle. Mitigation: provision only at T-14.8 and T-17.10, with explicit approval, and destroy afterwards (T-14.10, T-17.13).
- **The backend runs on localhost while CI runs in GitHub.** GitHub cannot reach the backend, so status is pulled rather than pushed (PD-9).
- **Windows-only environment.** All commands are PowerShell. On Windows, Docker Desktop must be running for Docker Compose and kind.

## 14. Cluster bootstrap and the final AWS demonstration (ADR 0006, ADR 0009)

EKS is destroyed after P14 and recreated for the final demo (T-17.10). Everything the demo needs is reinstalled with **one bootstrap procedure, using the same files in this repo and in `devops-deployments` that were tested on kind**. There is no second, EKS-only copy of any manifest, chart or values file.

**Configuration reuse rules:**
- Namespaces, Kubernetes RBAC, Argo CD Applications, Helm values for the monitoring and logging charts, Grafana dashboards and Prometheus rules all come from `kubernetes/`, `argocd/`, `monitoring/` and `devops-deployments`.
- Chart and Argo CD versions are the ones pinned during P13 and P15.
- Genuine cluster differences (e.g. storage class, node size, how services are reached) are expressed only as **small, documented parameters**: a values override or a variable, chosen in T-17.9. They are not forked copies.

**Bootstrap order** (documented as a runbook in T-17.9 and rehearsed on a fresh kind cluster before AWS is touched):

1. Create the cluster: `kind create cluster`, or with approval `terraform apply` followed by `aws eks update-kubeconfig`.
2. Create the namespaces (`kubernetes/`): `devops-system`, `argocd`, `monitoring`, `alpha-staging`, `beta-staging`, `alpha-production`, `beta-production`.
3. Install Argo CD (pinned version) in `argocd`.
4. Restore GitOps repository connectivity. The `devops-deployments` deploy key is supplied by the user from their own storage (never from git), and the connection must show `Successful`.
5. Apply the Argo CD Applications (`argocd/applications/`): `customer-management-staging`, `inventory-management-staging`, `customer-management-production`, `inventory-management-production`.
6. Install kube-prometheus-stack (Prometheus, Grafana, Alertmanager), the dashboards and the alert rules (`monitoring/`).
7. Install Loki and Alloy (`monitoring/`), plus the Grafana data sources and the team isolation settings from PD-12.
8. Apply the Kubernetes RBAC (`kubernetes/`).
9. **Verify every component** (T-17.11):
   - nodes `Ready`; all pods in all seven namespaces ready;
   - Argo CD shows all 4 apps `Synced` and `Healthy`;
   - the repo connection is `Successful`;
   - `/health` of both apps responds in staging and production;
   - Grafana shows live metrics and Loki returns logs for both teams;
   - an alert test fires;
   - `kubectl auth can-i` gives the expected allow/deny results;
   - the portal (wherever PD-14 put it) shows the projects, scans and deployments.

**Where the portal runs (PD-14, decided by ADR in T-16.10, before the bootstrap is written):**
- **Option A, recommended:** the React portal, the backend and PostgreSQL stay on the laptop. Only the application workloads, Argo CD and observability run on EKS. The backend reaches GitHub over HTTPS and Argo CD or Kubernetes with a read-only credential (PD-9).
  - Lower cost, no public ingress, TLS or cloud secrets for the platform itself.
  - It matches the local-first rule.
- **Option B:** containerise the frontend and backend, run them in `devops-system` (PostgreSQL in-cluster or managed), with their own CI, and test this on kind first (T-16.11).
  - Closer to "deploy the completed platform on AWS" (guide introduction).
  - Adds containerisation, ingress, secrets and database work.

## 15. Team-specific monitoring and logging (PD-12, decided in T-16.9)

Two different things must not be confused:

| Concern | What it controls | Enough for isolation? |
| --- | --- | --- |
| **Dashboard/folder visibility** | Which dashboards a user can see in the Grafana UI (folder permissions) | **No.** A user who can use Explore, or query a shared data source, can still query every team's metrics and logs. |
| **Data-source/query isolation** | Which data a query can return at all | **Yes**, provided it is enforced in the data source or backend, not in the UI. |

**Proposed design (pending until T-16.9):**
- **Grafana organisations per team.** There is one org for Alpha and one for Beta (plus the Admin's main org). Each org has its own dashboards and **its own data sources**, and users are members only of their team's org. This works in Grafana OSS. Per-data-source permissions inside a single org are not relied on, because they are not an OSS feature.
- **Loki multi-tenancy for logs.**
  - Loki runs with authentication enabled (multi-tenant), with one tenant per team (e.g. `alpha`, `beta`).
  - Alloy routes logs to a tenant by namespace (`alpha-*` to `alpha`, `beta-*` to `beta`).
  - Each team org's Loki data source sends only its own tenant ID, and users cannot edit the data sources.
- **Metrics.** Prometheus has no built-in tenancy, so the choice is between:
  - (a) a per-team data source that enforces a namespace label filter through a label-enforcing proxy (a new component, so it needs an ADR);
  - (b) accepting shared, read-only cluster metrics and documenting that limitation.
  T-16.9 picks one and records it in an ADR.
- **Separate team identities.** Each team's users exist only in their own org. Kubernetes uses a ServiceAccount, Role and RoleBinding per team namespace (T-16.2).
- **Verification (T-16.9):** an Alpha user cannot get Beta logs or metrics through dashboards, Explore **or** a direct data-source query.
