# DevOps Platform: Final Year Project

An Internal Developer Platform. Developers in two teams (Alpha, Beta) log in to a React portal and create a project from a template. The platform then creates the GitHub repo, and a standard pipeline tests it, builds it, scans it with Trivy, publishes it to GHCR, deploys it with Argo CD (GitOps) to Kubernetes, and monitors and logs it (Prometheus, Grafana, Loki).

Environment: Windows, PowerShell, VS Code. Repo root: `D:\DevOpsPlatform`.

## Current status

@docs/PROGRESS.md

## Source of truth (read before planning; do not contradict)

1. `docs/decisions/` (ADRs) override everything below them. Read them before proposing any design change.
2. `docs/TASKS.md`: the plan (P1 to P17 = guide Part H order; task IDs `T-<P>.<n>`). Read the current task's line and its **Done when** condition before planning.
3. `docs/PRD.md`: scope, FR/NFR IDs, and the **Out of scope** list (binding).
4. `docs/ARCHITECTURE.md`: stack, folder layout, ports, names, namespaces, CI/CD flow, pending decisions (PD-n).
5. `DevOps-Platform-Implementation-Guide.md`: the original guide, for step details. Never edit it. (`docs/reference/required-files.md` is the archived setup checklist; it is not needed for development and must not be edited.)

When to read the other docs:
- Before any SQL or schema change: `docs/DATA_MODEL.md`.
- Before adding or changing an endpoint: `docs/API.md`.
- Before writing code: `docs/CONVENTIONS.md`.
- Before writing tests or closing a task: `docs/TESTING.md`.

## Tech stack (versions are pinned in `docs/ARCHITECTURE.md` §2 when installed)

- **Portal:** React + TypeScript (Vite), React Router, Axios, Lucide.
- **Backend:** Node.js + Express + TypeScript, `pg`, bcrypt, JWT, zod, helmet, express-rate-limit. **Database:** PostgreSQL in Docker Compose.
- **Templates:** Node.js/Express (`templates/node-template`), Python/FastAPI (`templates/python-template`).
- **Tests:** Vitest, Supertest, React Testing Library, pytest.
- **Pipeline:** Docker, GitHub Actions (`ci.yml`, `release.yml`), Trivy, GHCR.
- **Deploy:** Helm (`helm/application`), Argo CD, Kubernetes (kind locally, EKS on AWS), Terraform.
- **Observability:** kube-prometheus-stack (Prometheus, Grafana, Alertmanager), Loki, Grafana Alloy. **Docs portal:** MkDocs Material (root `mkdocs.yml`, `docs/`).

## Fixed values (do not change without an ADR)

- **Ports:** React 5173 · backend 5000 · Node app 3000 · Python app 8001 · PostgreSQL 5432 · Grafana 3001 (port-forward `3001:80`) · Argo CD 8080 · MkDocs 8000.
- **Apps** (repo, image, Helm release, Deployment, DB name): `customer-management` (Alpha, Node), `inventory-management` (Beta, Python).
- **Images:** `ghcr.io/OWNER/<app>:COMMIT_SHA`.
- **Namespaces:** `devops-system`, `argocd`, `monitoring`, `alpha-staging`, `beta-staging`, `alpha-production`, `beta-production`.
- **Roles (ADR 0007):** platform role `users.platform_role` = Admin | User. Team role `team_members.membership_role` = Team Lead | Developer, valid only in that team.
- **Teams:** Alpha Development Team, Beta Development Team.
- **Repos:** `devops-platform` (this repo), `devops-deployments` (GitOps values).

## Key commands

Commands are added here by the task that creates them. Until then, they are not available.

- Frontend dev server: `cd frontend; npm run dev` (T-1.2). Frontend tests: `cd frontend; npm test` (T-1.3).
- Backend dev server: `cd backend; npm run dev` (T-2.1). Backend tests: `cd backend; npm test` (T-2.1).
- Database: `docker compose up -d` and `docker compose ps` (T-3.1).
- Python template tests: `cd templates/python-template; pytest` (T-6.2).
- Helm: `helm lint ./helm/application` (T-12.1). Terraform: `terraform init`, `terraform validate`, `terraform plan` (T-14.x).

## Hard rules

1. **Work order.** Work on exactly one task from `docs/TASKS.md` at a time, the "Next task" in `docs/PROGRESS.md`. Never start a later task or priority, and never build ahead "while you're there".
2. **Before coding,** state the task ID, the plan, the files you will create or modify, and how you will verify the result. Wait for approval.
3. **After coding,**
   - run the task's verification (tests or commands) and show the output;
   - tick the task in `docs/TASKS.md` and update `docs/PROGRESS.md`;
   - suggest a commit message `T-<P>.<n>: <summary>`.
   Do not commit or push unless asked.
4. **No changes on your own authority.** Never change the architecture, tech stack, plan, ports, names or namespaces yourself. Propose the change, wait for approval, then record it in `docs/decisions/` and update the affected docs.
5. **Missing details.** If a task needs something the docs don't specify (a PD-n item, a version, a dependency), stop and ask. Do not guess, and do not add libraries the docs don't list.
6. **Secrets.** Never commit or print `.env` files, private keys (`*.pem`, `*.key`), tokens or Terraform state. Secrets live only in environment variables. Update `.env.example` whenever you add a variable.
7. **Backend authorisation.** Every protected backend route checks:
   - identity: a valid, unrevoked JWT and an active user loaded from the DB, else 401;
   - the platform role for Admin-only operations, else 403;
   - the caller's **current team membership and team role in the owning team, read from the DB**, else 403.
   Never authorise from a role in the JWT alone. Hiding a frontend button is not enough. There is no public registration.
8. **GitOps deployments.** CI updates `devops-deployments`; Argo CD syncs it. CI never runs `kubectl` or `helm` against a cluster. Manual `kubectl` and `helm` against kind are allowed only in P11 and P12.
9. **Immutable image tags.** Deploy with commit-SHA image tags only. Helm values and Argo CD never reference `latest`.
10. **Trivy gate.** Trivy runs before publishing, and CRITICAL or HIGH findings fail the pipeline. Never publish or deploy an image that is untested, failed or unscanned. `ci.yml` (PRs) never publishes; only `release.yml` on protected `main` does.
11. **Local first.** Develop with kind, Docker Desktop and PostgreSQL in Docker Compose. Touch AWS only in P14 and T-17.10 to T-17.13. Clusters are rebuilt only with the kind-tested files (`docs/cluster-bootstrap.md`, from T-17.9).
    - Never run `terraform apply`, `terraform destroy` or consequential `aws` commands without the user's explicit approval for that run.
    - After AWS work, remind the user to destroy the resources.
12. **Windows.** Give PowerShell commands for Windows.
13. **No placeholders.** Create folders and files only when the current task needs them.
14. **Commit messages:** meaningful and to the point.
    - Format: `T-<P>.<n>: <what changed>`, or `docs: …` / `chore: …` for non-task work.
    - Imperative mood, under 72 characters. Say what changed, not "update files" or "fix stuff".
    - One task per commit. Add a short body (2–4 lines) only if the reason isn't obvious.
    - Example: `T-2.3: add Express server with /api/health endpoint`
    - Never add Co-Authored-By, 'Generated with Claude Code', or any other AI attribution or trailer to commit messages or PR descriptions. The commit message is only the subject line (and an optional short body).

## Workflow per session

1. Read `docs/PROGRESS.md` (imported above) and the next task in `docs/TASKS.md`.
2. Plan (in plan mode). Check the plan against PRD, ARCHITECTURE and the ADRs. List the files and tests.
3. Implement after approval. Keep the change inside the task's scope.
4. Verify with evidence (the commands and their output). Use the `reviewer` agent to compare the change against the task.
5. Run `/finish-task`: tick the task, log it in PROGRESS, write an ADR if a decision was made, propose the commit message.

## Definition of Done

- The **Done when** condition is met and shown.
- The tests pass, and new 401/403 tests exist for new protected routes.
- No secrets appear in git.
- The docs are updated if behaviour, endpoints, schema, ports or names changed.
- TASKS and PROGRESS are updated, and a commit message is proposed.
