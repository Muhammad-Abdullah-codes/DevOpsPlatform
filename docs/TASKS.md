# Implementation plan

The plan follows guide **Part H §1, "Recommended implementation order"**, priorities P1 to P17.

**Numbering (ADR 0003):** the task ID is `T-<priority>.<n>`. The guide's Phase and Stage numbers are cited only as sources:
- `Ph10/St9 10.4` means Phase 10 (Stage 9), Step 10.4.
- `St13 13.3` means Part C to F, Stage 13, Step 13.3.

**Rules:**
- Work on one task at a time, in order. Never start a task of a later priority until the current priority's completion condition is met.
- Tick `[x]` only when **Done when** has been verified (see `docs/TESTING.md` §5).
- `PD-n` refers to pending decisions in `docs/ARCHITECTURE.md` §12. Decide them in the task named, before writing code.
- **USER** marks a step only the user can do (accounts, consoles, approvals).

---

## P1: React frontend
Guide: Ph3/St3 3.1 to 3.6. Requirement: FR-22 (shell for all FRs).
Completion: **the portal opens and navigation works.**

- [x] **T-1.1** Verify the development environment.
  - Run `node --version`, `npm --version`, `git --version`, `docker --version` and `docker compose version`. Docker Desktop must be running.
  - **Done when:** every command prints a version, and the versions are recorded in PROGRESS.md.
- [x] **T-1.2** Scaffold the Vite React + TypeScript app (Ph3 3.1).
  - Delete `frontend/.gitkeep` first, then run `npm create vite@latest frontend -- --template react-ts`.
  - In `frontend/`, run `npm install`, then `npm install axios react-router-dom lucide-react`.
  - Pin the versions in ARCHITECTURE §2 (PD-1).
  - **Done when:** `npm run dev` serves the app at http://localhost:5173.
- [x] **T-1.3** Set up Vitest and React Testing Library (ADR 0002).
  - **Done when:** `npm test` runs one smoke test that renders the app and passes. The test command is recorded in CLAUDE.md.
- [x] **T-1.4** Create the folders and the API service (Ph3 3.2, 3.6).
  - Create `src/components`, `pages`, `layouts`, `services` and `context`.
  - Create `src/services/api.ts` with `baseURL: "http://localhost:5000/api"`.
  - **Done when:** the folders exist, `api.ts` compiles, and `npm run build` succeeds.
- [x] **T-1.5** Main layout, sidebar and routes (Ph3 3.3, 3.5).
  - Create a sidebar per ARCHITECTURE §6.
  - Create placeholder pages: Login, Dashboard, Teams, TeamMembers, Projects, CreateProject, ProjectDetails, Deployments, DeploymentDetails, Security, Monitoring, Users, Documentation.
  - **Done when:** every sidebar link opens its page in the browser without console errors, and an RTL test asserts that all sidebar links render.
- [x] **T-1.6** Dashboard layout (Ph3 3.4).
  - Show widgets for total projects, total teams, active deployments, failed deployments, recent project activities and deployment status. Use placeholder values; they are wired up in T-5.6.
  - **Done when:** the dashboard shows all six widgets, and an RTL test checks their labels.

## P2: Node.js backend
Guide: Ph4 4.1 to 4.3, 4.6. Requirement: base for all FRs.
Completion: **the APIs work.**

- [x] **T-2.1** Initialise the backend (Ph4 4.1).
  - Delete `backend/.gitkeep`, then run `npm init -y`.
  - Install the guide's packages, plus `vitest` and `supertest` and the TypeScript `@types/*` packages they need. **List these in the plan for approval.**
  - Add `tsconfig.json` and the `dev`, `build` and `test` scripts. Pin the versions (PD-1).
  - **Done when:** `npx tsc --noEmit` passes and `npm test` runs (0 tests is OK).
- [x] **T-2.2** Backend structure (Ph4 4.2).
  - Create `src/config`, `controllers`, `middleware`, `models`, `routes`, `services` and `utils`, plus `src/app.ts` and `src/server.ts` (CONVENTIONS §2).
  - **Done when:** the tree matches ARCHITECTURE §4 and it compiles.
- [x] **T-2.3** Express server with the health endpoint (Ph4 4.3).
  - Set up `helmet`, `cors({ origin: FRONTEND_URL })`, JSON parsing and `GET /api/health` on port 5000.
  - Create `backend/.env` from `.env.example` (the user does this; Claude cannot read it).
  - **Done when:** `npm run dev` logs "Backend running on port 5000", `Invoke-RestMethod http://localhost:5000/api/health` returns `status: success`, and a Supertest test passes.
- [x] **T-2.4** 404 handler, error handler and rate limiting.
  - Use the JSON error format from API.md §2, and apply `express-rate-limit` to `/api`.
  - **Done when:** Supertest shows that an unknown route returns a 404 JSON error and that a thrown error returns a 500 JSON error without a stack trace.
- [x] **T-2.5** Connect the frontend to the backend (Ph3 3.6 Testing).
  - The dashboard shows the API status from `/api/health`.
  - **Done when:** with both servers running, the portal at :5173 shows "API running" and there are no CORS errors in the browser console.

## P3: PostgreSQL
Guide: St2 2.2, Ph4 4.4, 4.5. Requirements: FR-16, FR-18, FR-20 (storage).
Completion: **data is saved and retrieved.**

- [x] **T-3.1** PostgreSQL in Docker Compose (ADR 0002).
  - Create a root `docker-compose.yml` with a `postgres` service on 5432 and a named volume. Credentials come from the root `.env`, and the database is `devops_platform`. Pin the image version (PD-1).
  - **Done when:** `docker compose up -d` shows the service healthy in `docker compose ps`, and a test row survives `docker compose down` followed by `docker compose up -d` (without `-v`).
- [x] **T-3.2** Finalise the data model design (St2 2.2, Ph4 4.5).
  - Define the columns, types, primary and foreign keys, unique and check constraints, timestamps and indexes for all 11 tables in DATA_MODEL.md. Include the ER diagram.
  - **Done when:** the user approves the updated DATA_MODEL.md.
- [x] **T-3.3** Write `database/schema.sql` (Ph4 4.5).
  - Decide PD-16 (how schema changes are applied later).
  - **Done when:** applying it to an empty `devops_platform` (via `docker compose exec postgres psql ...`) gives no errors, and `\dt` lists exactly 11 tables.
- [x] **T-3.4** Database connection (Ph4 4.4).
  - Create `src/config/database.ts` with a `pg` Pool built from `DATABASE_URL`. `/api/health` reports the database status.
  - **Done when:** health shows the database connected. After `docker compose stop postgres`, health reports a connection failure without crashing (TC-12 rehearsal).
- [x] **T-3.5** Seed the reference data.
  - Seed `templates` (`node-template`, `python-template`) and `environments` (`staging`, `production`).
  - **Done when:** an integration test inserts and reads back a row, and `SELECT` returns the seeded rows.

## P4: Authentication
Guide: St20 20.2, 20.3, St2 2.3. Requirements: FR-1, FR-13, FR-14, FR-20. ADR 0004.
Completion: **users can log in.**

- [x] **T-4.1** Secure Admin seed/setup procedure.
  - Decide PD-3 first.
  - **Done when:** the procedure creates exactly one user with `platform_role = Admin` and a bcrypt hash. Re-running it does not create a duplicate. No password appears in git, the logs or `schema.sql`.
- [x] **T-4.2** Login (St20 20.2).
  - **Before any code,** decide PD-2 (token lifetime and logout behaviour: client-side removal vs server-side revocation) with the user, and move ADR 0008 from Proposed to Accepted.
  - Create `authController.ts` and `POST /api/auth/login` (bcrypt compare, JWT issue).
  - **Done when:** Supertest shows valid credentials return 200 with a token, and a wrong password or unknown email returns 401 (TC-07).
- [x] **T-4.3** Token validation.
  - Add the `authenticate` middleware, `GET /api/auth/me` and `POST /api/auth/logout`.
  - The `authenticate` middleware loads the user from the DB on every request.
  - **Done when:** Supertest shows that no token, a malformed token, an expired token or a deactivated user each return 401 (TC-08), and that a valid token reaches `/me`.
  - **Also:** a test reuses a token after `POST /api/auth/logout`. It expects 401 if PD-2 chose server-side revocation; otherwise it asserts the documented accepted behaviour from ADR 0008.
- [x] **T-4.4** Authorisation (St20 20.3).
  - Create `middleware/authorize.ts` for the platform-role check (Admin), plus a team-context helper. The helper resolves the resource's owning team and reads the caller's **current** `team_members.membership_role` from the DB (ADR 0007).
  - **Done when:** unit and Supertest tests show:
    - a non-Admin on an Admin-only route gets 403;
    - a non-member gets 403;
    - a Developer on a Team-Lead-only operation gets 403;
    - a role held in another team does not grant access;
    - a member removed in the DB gets 403 on the next request with the same JWT;
    - Admin is allowed.
- [x] **T-4.5** Audit logging.
  - Log login, logout and failed login to `audit_logs`, and add `GET /api/audit-logs` (Admin).
  - **Done when:** the tests show rows written for each action, and a non-Admin gets 403 on `/api/audit-logs`.
- [x] **T-4.6** Frontend login.
  - Wire up `Login.tsx`, the auth context in `src/context/`, the Axios bearer header, protected routes and logout. Decide PD-2 (token storage).
  - **Done when:** the seeded Admin logs in and reaches the Dashboard. Logout returns to Login. Opening a protected URL while logged out redirects to Login. RTL tests cover the redirect.

## P5: Team management
Guide: St22 22.1, 22.2, 22.5, St20 20.3. Requirements: FR-2, FR-13, FR-14, FR-15, FR-22.
Completion: **teams and members work.**

- [x] **T-5.1** Users API (`platformRole` is `Admin` or `User`).
  - **Done when:** Supertest shows:
    - the Admin can create, list, get and patch users, including the platform role; a duplicate email returns 409;
    - a Team Lead gets only the reduced user list (`id`, `name`, `email`);
    - Developers get 403 on the list, and non-Admins get 403 on create and patch;
    - an Admin cannot demote or deactivate themself.
- [x] **T-5.2** Teams API.
  - **Done when:** the Admin creates teams. A non-Admin creating a team gets 403. `GET /api/teams` returns only the caller's teams for non-Admins.
- [x] **T-5.3** Team members API.
  - `GET`, `POST` (body `{ userId, role }`), `PATCH` (Admin only) and `DELETE` on `/api/teams/:teamId/members`, with the membership rules in API.md §3.
  - **Done when:** Supertest shows:
    - the Admin adds a user as `Team Lead` and as `Developer`, and changes a role;
    - an Alpha Team Lead adds and removes an Alpha `Developer`;
    - an Alpha Team Lead gets 403 for adding with `"role": "Team Lead"`, changing or removing their own membership, removing another Team Lead, and any Beta operation (TC-06 rehearsal);
    - a Developer adding members gets 403;
    - a duplicate member returns 409.
- [x] **T-5.4** `Users.tsx` (Admin).
  - **Done when:** a user created in the UI appears in the list with the right platform role. A non-Admin does not see the page, and the API still returns 403.
- [x] **T-5.5** `Teams.tsx` and `TeamMembers.tsx`.
  - **Done when:** in the UI, the Admin creates a team and adds members as Team Lead or Developer. That team's Team Lead adds and removes Developers. The Team Lead role option is not offered to Team Leads, and the API still enforces this.
- [x] **T-5.6** Dashboard summary.
  - Add `GET /api/dashboard/summary` and wire it to the Dashboard (Ph3 3.4).
  - **Done when:** the team and project counts match the database, and the results are scoped to the caller's teams.

## P6: Project templates
Guide: Ph5/St4 5.1 to 5.4. Requirements: FR-3, FR-4.
Completion: **applications can be generated.**

- [x] **T-6.1** Node.js template (Ph5 5.1).
  - Create:
    - `src/app.js`: exports the Express app with `GET /health` and `GET /api/info`, and **does not listen**;
    - `src/server.js`: imports `app.js` and listens on `PORT` (default 3000);
    - `tests/health.test.js`: Vitest + Supertest importing `app.js` directly, with no listening server;
    - `package.json` and `README.md`.
  - **Done when:** `npm test` passes in `templates/node-template` without opening port 3000, and `npm start` serves http://localhost:3000/health.
- [x] **T-6.2** Python template (Ph5 5.2).
  - Create `app/main.py` (FastAPI, port 8001, `/health`, `/api/info`), `tests/test_health.py`, `requirements.txt` and `README.md`. Decide PD-17.
  - **Done when:** `pytest` passes, and Uvicorn serves http://localhost:8001/health.
- [x] **T-6.3** Template placeholders.
  - Decide PD-4 and add the placeholders to both templates.
  - **Done when:** the placeholders are documented in CONVENTIONS §4, and both templates' tests still pass.
- [x] **T-6.4** `services/projectGenerator.ts` (Ph5 5.4).
  - It validates the name, copies the template to a temporary directory, replaces the placeholders and returns the project info.
  - **Done when:** Vitest shows an invalid name is rejected, the output contains no unreplaced placeholders, and the temporary directory is cleaned up.
- [ ] **T-6.5** Template selection (Ph5 5.3).
  - Add `GET /api/templates` and template cards in `CreateProject.tsx` ("Node.js REST API: Express application", "Python REST API: FastAPI application").
  - **Done when:** the page lists both templates from the API.

## P7: GitHub integration and automated project creation
Guide: St13 13.1 to 13.5, St14 14.1 to 14.4. Requirements: FR-3, FR-5, FR-16, FR-17.
Completion: **repositories are created automatically.**

- [ ] **T-7.1** GitHub App with least privilege (St13 13.1, 13.2). **USER** creates and installs it; Claude prepares the checklist.
  - **Decide PD-5 first.** That covers the owner: organisation or personal account. The docs check found that creating repos with an installation token is documented for organisations; for a personal account it is unclear and may need a user token.
  - **Permissions (request only what is needed, each with its reason):**
    - Repository creation: use GitHub's dedicated repository-creation permission **if GitHub currently offers one** for the org-repo endpoint. Request Administration: write only if GitHub documents it as required, and record why.
    - Contents: write, to push the generated files.
    - **Workflows: write**, required to push files under `.github/workflows/` (the templates contain `ci.yml` and `release.yml`).
    - Actions: read, for workflow runs and artifacts (PD-9).
    - Metadata: read (mandatory).
    - Nothing else without a documented reason.
  - **Repository access:**
    - Adding a new repo to a "selected repositories" installation needs a **user** token (`PUT /user/installations/{id}/repositories/{repo_id}`), which the backend does not have.
    - Prefer installing on **"All repositories" of a dedicated organisation**, and confirm that a newly created repo is immediately reachable with the installation token.
  - **Verification method:** call each endpoint once and read the `X-Accepted-GitHub-Permissions` response header. Record the final permission list and reasons in an ADR.
  - Put `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID` and `GITHUB_PRIVATE_KEY_PATH` in `backend/.env`, and store the key at `backend/private-key.pem`.
  - **Done when:**
    - the App is installed with exactly the documented permissions;
    - a test call creates a repo and pushes a workflow file using the installation token;
    - `git status` shows the key file ignored;
    - the ADR exists.
- [ ] **T-7.2** `services/githubService.ts` (St13 13.3).
  - Implement `createRepository`, `pushProjectFiles`, `getRepository`, `getWorkflowStatus` and `getRepositoryBranches` using installation tokens.
  - **Done when:** the unit tests pass with mocked HTTP, and a manual script creates and reads a test repo (the user confirms it on GitHub).
- [ ] **T-7.3** Project creation job (St14 14.2).
  - Create `services/projectCreationService.ts`, implementing the state machine and failure handling in DATA_MODEL §6. The full request is stored in `project_jobs` before any work starts.
  - **Done when:** tests show:
    - the full sequence ends in `Completed`, with `projects`, `repositories` and `project_jobs.project_id` written in one transaction;
    - a failure at each step ends in `Failed`, with `failed_step` and a sanitised error, and no `projects` row;
    - terminal states never change;
    - the temporary workspace is cleaned up;
    - a repo created before the failure is recorded in `repository_url`.
- [ ] **T-7.4** Projects API (St14 14.1).
  - Add `POST /api/projects` (202 + jobId), `GET /api/project-jobs`, `GET /api/project-jobs/:jobId`, `GET /api/projects`, `GET /api/projects/:projectId` and `PATCH /api/projects/:projectId`.
  - **Done when:** Supertest shows:
    - Alpha Developer to Alpha gets 202, while Alpha to Beta gets 403;
    - a Beta Developer patching an Alpha project gets 403;
    - a duplicate project or active-job name returns 409;
    - failed jobs appear in the job history but never in `GET /api/projects`.
- [ ] **T-7.5** `CreateProject.tsx` form (St14 14.3).
  - Fields: name, description, team, template, repository visibility, environment. Show the live job status.
  - **Done when:** submitting the form shows the status progressing to `Completed` or `Failed`.
- [ ] **T-7.6** `Projects.tsx` and `ProjectDetails.tsx` (St13 13.4).
  - Add `GET /api/projects/:projectId/repository`. The details page shows the repository name, URL, default branch and latest commit.
  - **Done when:** the details page shows the real GitHub data for a created project.
- [ ] **T-7.7** End-to-end creation (St13 13.5, St14 14.4).
  - Through the portal, create `customer-management` (Alpha, node-template) and `inventory-management` (Beta, python-template).
  - **Done when:** both repos exist on GitHub with the generated files (the user verifies on GitHub), and both show as `Completed` in the portal.

## P8: Docker
Guide: Ph6/St5 6.1 to 6.5. Requirement: FR-6.
Completion: **both applications run in containers.**

- [ ] **T-8.1** Node Dockerfile and `.dockerignore` (Ph6 6.1, 6.3).
  - Use a pinned LTS image, a non-root user, production dependencies only, `EXPOSE 3000` and a `HEALTHCHECK`.
  - **Done when:** `docker build -t customer-management:local ./templates/node-template` succeeds, `docker run -d -p 3000:3000 --name customer-management customer-management:local` serves http://localhost:3000/health, and the process is not root.
- [ ] **T-8.2** Python Dockerfile and `.dockerignore` (Ph6 6.2, 6.3).
  - Port 8001.
  - **Done when:** `docker build -t inventory-management:local ./templates/python-template` succeeds, `docker run -d -p 8001:8001 --name inventory-management inventory-management:local` serves http://localhost:8001/health, and the process is not root.
- [ ] **T-8.3** Container health.
  - **Done when:** `docker ps` shows both containers as `healthy`. Then stop and remove the test containers.

## P9: GitHub Actions (CI)
Guide: Ph7/St6 7.1 to 7.5, St15 15.1. Requirements: FR-6, FR-7.
Completion: **CI pipelines pass.**

- [x] **T-9.1** Node template `.github/workflows/ci.yml`.
  - Runs on pull requests: Node setup, install, test, Docker build check. No publishing.
  - **Done when:** the workflow YAML is valid, and it is reviewed against CONVENTIONS §6.
- [x] **T-9.2** Python template `.github/workflows/ci.yml`.
  - Python setup, install requirements, pytest, Docker build check.
  - **Done when:** the same conditions as T-9.1.
- [ ] **T-9.3** Get the workflows into the demo repos.
  - Add the template's workflow and Docker files to `customer-management` and `inventory-management` (the method is chosen in the task plan).
  - **Done when:** a PR in each repo shows a green CI run in the Actions tab (Ph7 7.5; the user confirms).
- [ ] **T-9.4** CI failure checks.
  - **Done when:** a PR with a failing test fails CI (TC-03), and a PR with an invalid Dockerfile instruction fails the build (TC-04). The results are noted in PROGRESS.md.
- [ ] **T-9.5** CI status in the portal.
  - `getWorkflowStatus` feeds the CI and Actions status on `ProjectDetails.tsx`.
  - **Done when:** the status matches the latest Actions run for both projects.

## P10: Trivy and GHCR publishing
Guide: St16 16.1 to 16.5, St15 15.2 to 15.4, Ph8/St7 8.1, 8.2. Requirements: FR-6, FR-8, FR-18. ADR 0005.
Completion: **security scans work, and CRITICAL/HIGH findings block publishing.**

- [ ] **T-10.1** Local Trivy (St16 16.1, 16.2).
  - **Done when:** `trivy --version` works, and `trivy image customer-management:local` prints a report.
- [ ] **T-10.2** Node template `release.yml`.
  - On push to `main`: test, build with tag `${{ github.sha }}`, Trivy (pinned action, `CRITICAL,HIGH`, `exit-code: '1'`), GHCR login with `GITHUB_TOKEN` (`contents: read`, `packages: write`), then push `ghcr.io/OWNER/customer-management:<sha>`.
  - **Done when:** a push to `main` in `customer-management` publishes the SHA-tagged image, visible in GHCR (the user confirms).
- [ ] **T-10.3** Python template `release.yml`.
  - The same pipeline for `ghcr.io/OWNER/inventory-management:<sha>`.
  - **Done when:** the image is published from `inventory-management`.
- [ ] **T-10.4** Protect `main`. **USER.**
  - Add branch protection on `main` in both app repos (changes via PR; CI must pass).
  - **Done when:** a direct push to `main` is rejected, or the PR rule is shown in the settings.
- [ ] **T-10.5** Trivy gate test (TC-05).
  - **Done when:** a release run with an intentionally vulnerable image fails at the Trivy step, and no new tag appears in GHCR.
- [ ] **T-10.6** Store scan results.
  - Decide PD-9 (how results reach PostgreSQL; ARCHITECTURE §12 gives the intended pull design). `release.yml` uploads the Trivy JSON report and a summary as an artifact.
  - Store the DATA_MODEL §7 fields in `security_scans`, with no full report in DB text columns. Add `GET /api/security-scans` and `GET /api/projects/:projectId/security-scans`.
  - **Done when:**
    - both projects have scan rows with the commit SHA, image reference/digest, scanner version, counts, `policy_result` and a report reference;
    - a blocked scan is stored as `blocked`;
    - the endpoints pass the 401/403 tests.
- [ ] **T-10.7** `Security.tsx` (St16 16.5).
  - **Done when:** the page shows the project name, last scan date, total, critical and high counts and the scan status for both projects.

## P11: Kubernetes (local, kind)
Guide: Ph10/St9 10.1 to 10.3, 10.5. Requirement: FR-9.
Completion: **applications deploy locally.**

- [ ] **T-11.1** Install the tools and the cluster.
  - Install kubectl, kind and Helm (pin the versions), and create the kind cluster (PD-15).
  - **Done when:** `kubectl get nodes` shows the node `Ready`.
- [ ] **T-11.2** Namespaces (Ph10 10.2).
  - Create the `devops-system`, `alpha-staging` and `beta-staging` manifests in `kubernetes/`.
  - **Done when:** `kubectl get ns` lists all three.
- [ ] **T-11.3** `customer-management` manifests (Ph10 10.3).
  - Deployment, Service and ConfigMap with secret references, requests and limits, and readiness and liveness probes on `/health:3000`, in `alpha-staging`. Decide PD-6 (image pull).
  - **Done when:** the pod is `Ready`, and `kubectl port-forward` to it serves `/health`.
- [ ] **T-11.4** `inventory-management` manifests.
  - The same as T-11.3, in `beta-staging` on port 8001.
  - **Done when:** the pod is `Ready`, and `/health` is served via port-forward.
- [ ] **T-11.5** Self-healing checks.
  - **Done when:** deleting a pod creates a replacement (TC-01), and a wrong probe port makes the pod fail its health check (TC-02). Revert the wrong port afterwards.

## P12: Helm
Guide: Ph10 10.4, 10.5, St17 17.2. Requirement: FR-9.
Completion: **applications deploy using the reusable chart.**

- [ ] **T-12.1** Chart `helm/application`.
  - Create `Chart.yaml` and `values.yaml`, plus `templates/deployment.yaml`, `templates/service.yaml` and `templates/configmap.yaml` (one `templates/` folder; ADR 0003).
  - **Done when:** `helm lint ./helm/application` passes, and `helm template` renders for both apps.
- [ ] **T-12.2** `customer-management` via Helm.
  - Remove the P11 raw deployment, then run `helm install customer-management ./helm/application -n alpha-staging` with the app values (port 3000, SHA tag).
  - **Done when:** the pods are `Ready`, and `kubectl get pods,services -n alpha-staging` is shown.
- [ ] **T-12.3** `inventory-management` via Helm.
  - The same in `beta-staging` (port 8001).
  - **Done when:** the pods are `Ready`.

## P13: Argo CD and GitOps
Guide: Ph13/St12 13.1 to 13.4, Ph8/St7 8.3, St17 17.1 to 17.6. Requirements: FR-9, FR-10. ADR 0005.
Completion: **GitOps deployment works.**

- [ ] **T-13.1** `devops-deployments` repo (St17 17.1). **USER** creates the repo.
  - Decide PD-7 (the layout, and how Argo CD gets the chart).
  - **Done when:** the repo contains the staging values for both apps with the current SHA tags.
- [ ] **T-13.2** Install Argo CD in the `argocd` namespace (Ph13 13.1, 13.2), pinned version.
  - **Done when:** all pods are ready, and `kubectl port-forward svc/argocd-server -n argocd 8080:443` opens https://localhost:8080 with a working login.
- [ ] **T-13.3** Connect the repo (Ph13 13.3).
  - Use a read-only deploy key or a scoped credential.
  - **Done when:** the Argo CD UI shows the repository connection as `Successful`.
- [ ] **T-13.4** Staging Applications (Ph13 13.4).
  - Create `argocd/applications/customer-management-staging` (namespace `alpha-staging`) and `inventory-management-staging` (namespace `beta-staging`), with automated sync, prune and self-heal. Remove the P12 manual Helm releases first.
  - **Done when:** both apps are `Synced` and `Healthy`.
- [ ] **T-13.5** `release.yml` updates `devops-deployments` (St17 17.3).
  - Decide PD-8. The workflow commits the new SHA to the staging values only after the publish step succeeds.
  - **Done when:** a push to `main` produces a commit in `devops-deployments` with that SHA.
- [ ] **T-13.6** Automatic deployment end to end (St17 17.4, 17.6).
  - **Done when:** a source change pushed to `main` leads to the new version running in `alpha-staging` without any manual `kubectl apply`, with `kubectl get deployments,pods,services -A` shown.
  - Also: an invalid tag committed to Git never becomes ready (TC-09), and a values change in Git is detected and synced (TC-10).
- [ ] **T-13.7** Deployments in the portal (St17 17.5).
  - Decide PD-9 for deployment status. Add `GET /api/environments`, `GET /api/deployments` and `GET /api/deployments/:deploymentId`, plus `Deployments.tsx` and `DeploymentDetails.tsx`.
  - **Done when:** the details page shows the app, team, image SHA, environment, status, deployment time and Argo CD sync status, matching the cluster.

## P14: AWS and Terraform
Guide: Ph9/St8 9.1 to 9.4, Ph11/St10 11.1 to 11.4, Ph12/St11 12.1 to 12.4. ADR 0006.
Completion: **cloud infrastructure works, and it is destroyed after verification.**

- [ ] **T-14.1** AWS account hardening. **USER.**
  - Billing alerts, MFA, IAM Identity Center or a role, least privilege, no root credentials.
  - **Done when:** `aws sts get-caller-identity` shows a non-root identity.
- [ ] **T-14.2** Install Terraform and the AWS CLI (Ph9 9.1, Ph11 11.2).
  - **Done when:** `terraform --version` and `aws --version` print pinned versions.
- [ ] **T-14.3** Terraform layout and state.
  - Create `terraform/modules/{network,security,eks}` and `terraform/environments/{staging,production}`. Decide PD-10 (state backend). The state is never committed.
  - **Done when:** the layout exists, and `terraform init` succeeds in `environments/staging`.
- [ ] **T-14.4** `network` module (Ph9 9.3).
  - VPC, public and private subnets, route tables, internet gateway, and NAT gateway where required.
  - **Done when:** `terraform validate` passes.
- [ ] **T-14.5** `security` module.
  - Security groups, IAM roles and policies.
  - **Done when:** `terraform validate` passes.
- [ ] **T-14.6** `eks` module.
  - The cluster, managed node groups and cluster access.
  - **Done when:** `terraform validate` passes.
- [ ] **T-14.7** Environment configurations (PD-10: region, small instance sizes, cluster count).
  - **Done when:** `terraform plan` succeeds, and the user has reviewed the planned resources and their cost.
- [ ] **T-14.8** Provision. **USER approval required** before `terraform apply`.
  - **Done when:** the apply completes, and the resources are listed.
- [ ] **T-14.9** Connect and deploy (Ph12 12.1 to 12.4).
  - Run `aws eks update-kubeconfig --region <region> --name <cluster>`, then create the namespaces and deploy both apps using the **same** `kubernetes/` manifests and `helm/application` chart and values tested on kind. Note any EKS-specific parameter for T-17.9.
  - **Done when:** `kubectl get nodes` shows the nodes `Ready`, and `kubectl get pods -A` shows both apps running in their namespaces.
- [ ] **T-14.10** Destroy. **USER approval required** before `terraform destroy`.
  - **Done when:** the destroy completes, and the user confirms in the AWS console that no EKS clusters, node groups, NAT gateways, load balancers or EBS volumes are left.

## P15: Monitoring and logging (on kind)
Guide: St18 18.1 to 18.6, St19 19.1 to 19.5. Requirements: FR-11, FR-12.
Completion: **metrics and logs are available.**

- [ ] **T-15.1** Install `kube-prometheus-stack` in `monitoring` (St18 18.1 to 18.3), pinned chart.
  - **Done when:** every pod in `kubectl get pods -n monitoring` is ready.
- [ ] **T-15.2** Grafana access (St18 18.4).
  - **Done when:** `kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3001:80` opens http://localhost:3001 and the login works.
- [ ] **T-15.3** Application metrics.
  - Decide PD-11 and add the instrumentation and scrape configuration for both templates.
  - **Done when:** Prometheus shows request metrics for both apps.
- [ ] **T-15.4** Dashboards (St18 18.5).
  - Kubernetes Cluster, Application, Team Alpha, Team Beta and Platform, saved in `monitoring/grafana/`.
  - **Done when:** all five dashboards display live data.
- [ ] **T-15.5** Alerts (St18 18.6).
  - Application unavailable, high CPU, high memory, pod restarts, deployment failure and high error rate, in `monitoring/prometheus/`.
  - **Done when:** scaling an app to 0 fires "Application unavailable" in Alertmanager.
- [ ] **T-15.6** Loki and Alloy (St19 19.1 to 19.3) in `monitoring` (PD-19).
  - Alloy collects the container logs, and Loki is added as a Grafana data source.
  - **Done when:** Grafana Explore returns logs from `alpha-staging` and `beta-staging`.
- [ ] **T-15.7** Logging views (St19 19.4, 19.5).
  - All application logs, per application, errors, warnings, by namespace, by application.
  - **Done when:** an error triggered in `customer-management` is found in Explore.
- [ ] **T-15.8** `Monitoring.tsx`.
  - **Done when:** the page links to the Grafana dashboards relevant to the user's team.

## P16: RBAC, environments and the two-team demonstration
Guide: St20 20.4, 20.5, St21 21.1 to 21.5, St22 22.1 to 22.6, Part G (hosting decision). Requirements: FR-13, FR-19, FR-22.
Completion: **teams are isolated, and staging and production work.**

- [ ] **T-16.1** Platform permission matrix (St20 20.5, St22 22.5).
  - **Done when:** a Supertest suite automates all 7 isolation experiments (TESTING §4) and passes, and every protected route is confirmed to have 401 and 403 tests.
- [ ] **T-16.2** Kubernetes RBAC (St20 20.4).
  - ServiceAccounts, Roles and RoleBindings per team namespace in `kubernetes/`. No cluster-admin.
  - **Done when:** `kubectl auth can-i` shows the Alpha identity allowed in `alpha-*` and denied in `beta-*`, and the same in reverse for Beta.
- [ ] **T-16.3** Production namespaces and values (St21 21.1, 21.2).
  - Create `alpha-production` and `beta-production`, plus `values-staging.yaml` and `values-production.yaml`.
  - **Done when:** the namespaces exist, and `helm template` renders with each values file.
- [ ] **T-16.4** Production Argo CD apps (St21 21.3).
  - `customer-management-production` and `inventory-management-production`.
  - **Done when:** both are `Synced` and `Healthy`.
- [ ] **T-16.5** Release approval (St21 21.4).
  - A GitHub Environment `production` with a required reviewer (**USER**). The production job in `release.yml` updates the production values only after approval.
  - **Done when:** St21 21.5 passes: push, staging deploys, test, approve, production deploys, verify.
- [ ] **T-16.6** Teams via the portal (St22 22.1, 22.2).
  - The Admin creates the users (platform role `User`) and adds them to their team with the team roles.
  - **Done when:** both teams exist, each with 1 Team Lead and 2 Developers, and the dashboard shows Total teams 2 and Total developers 4.
- [ ] **T-16.7** Team projects via the portal (St22 22.3, 22.4). Decide PD-18.
  - **Done when:** for both apps the repo, image, scan, staging deployment, metrics and logs are verified.
- [ ] **T-16.8** Multi-team dashboard (St22 22.6).
  - **Done when:** the dashboard shows the totals (2 teams, 2 projects, 4 developers), successful and failed deployments, team-wise resource usage and team-wise project status.
- [ ] **T-16.9** Team-scoped monitoring and log access (St19 expected result).
  - Decide PD-12 using ARCHITECTURE §15: Grafana orgs per team, Loki tenants per team via Alloy, and the metrics approach. Record it in an ADR. Folder permissions alone are not acceptable.
  - **Done when:**
    - an Alpha user cannot obtain Beta logs or metrics through dashboards, Grafana Explore or a direct data-source query, and vice versa;
    - the Admin can see both;
    - the configuration lives in `monitoring/` (reused by T-17.9).
- [ ] **T-16.10** Platform hosting decision for the final demo (PD-14).
  - Write an ADR choosing Option A (portal, backend and PostgreSQL run locally) or Option B (containerised into `devops-system`), per ARCHITECTURE §14.
  - **Done when:** the user approves the ADR, and ARCHITECTURE §14 states the choice.
- [ ] **T-16.11** Apply the hosting decision on kind.
  - **If Option B:** add the platform Dockerfiles, CI and Helm/Argo CD config, and deploy to `devops-system` on kind.
  - **If Option A:** document how the local backend reaches GitHub, Argo CD and Kubernetes (read-only credential) during the EKS demo.
  - **Done when:** with Option B, the portal works from `devops-system` on kind. With Option A, the local portal shows live data from a kind cluster using the documented access method.

## P17: Documentation, testing and final evaluation
Guide: St23, St24, St25, Part G, Ph1 and Ph2 deliverables. Requirement: FR-21.
Completion: **the final evaluation is ready.**

- [ ] **T-17.1** Failure experiments (St23 23.1 to 23.4).
  - **Done when:** `docs/testing-report.md` holds TC-01 to TC-12 with the actual results and PASS/FAIL.
- [ ] **T-17.2** Rollback demonstration (St23 23.5, TC-11).
  - Deploy v1, then v2 (broken), then revert in `devops-deployments` and let Argo CD sync.
  - **Done when:** v1 is running again, and this is recorded in the report.
- [x] **T-17.3** MkDocs (St24 24.1, 24.4, 24.5).
  - Create `docs-venv` and install `mkdocs-material` (pinned). The root `mkdocs.yml` uses `docs/`, the Material theme and the Step 24.4 navigation. Internal specs and plans stay out of the nav unless chosen.
  - **Done when:** `mkdocs serve` serves http://127.0.0.1:8000 with search working.
- [x] **T-17.4** Portal pages (St24 24.3) in `docs/`.
  - `index`, `installation`, `developer-guide`, `project-creation`, `docker-guide`, `ci-cd-guide`, `kubernetes-guide`, `monitoring-guide`, `security-guide`, `troubleshooting` and `faq`.
  - The Architecture nav entry points to the existing `ARCHITECTURE.md`. No separate `architecture.md`, because it would collide with `ARCHITECTURE.md` on Windows.
  - **Done when:** every nav entry renders.
- [x] **T-17.5** `docs/onboarding.md` (St25 25.1).
  - **Done when:** it covers all 13 onboarding topics.
- [ ] **T-17.6** Publish the docs (St24 24.6). Decide PD-13.
  - `Documentation.tsx` links to the published docs.
  - **Done when:** the docs are reachable from the portal.
- [ ] **T-17.7** Onboarding demonstration (St25 25.2). **USER** records it.
  - **Done when:** a new test developer completes all 9 steps, and the recording exists.
- [ ] **T-17.8** Requirements specification and design diagrams (Ph1 and Ph2 deliverables).
  - System architecture, ER, use-case and sequence diagrams (Mermaid) are added to the docs.
  - **Done when:** the user reviews and approves them.
- [ ] **T-17.9** Cluster bootstrap procedure (ARCHITECTURE §14, ADR 0006, ADR 0009). Requires T-16.10 and T-16.11 to be done.
  - Write `docs/cluster-bootstrap.md`: the complete, ordered PowerShell procedure that rebuilds everything on an empty cluster, using **only** the files already tested on kind (`kubernetes/`, `argocd/`, `monitoring/`, `helm/application`, `devops-deployments`, pinned versions). It covers:
    1. the required namespaces (all seven);
    2. Argo CD (pinned);
    3. GitOps repo connectivity (the deploy key comes from the user, never from git);
    4. the staging and production Argo CD Applications (all four);
    5. kube-prometheus-stack, dashboards and alert rules;
    6. Loki, Alloy, Grafana data sources and the team isolation config (PD-12);
    7. Kubernetes RBAC;
    8. the platform workload, if Option B was chosen;
    9. the verification checklist used in T-17.11.
  - Any EKS-specific difference (e.g. storage class) is a documented parameter or values override, not a copied file. Decide whether a helper PowerShell script is added, and where, in this task's plan.
  - **Done when:** the procedure, run from scratch on a **freshly created kind cluster**, passes the full T-17.11 checklist with no manual steps outside the document.
- [ ] **T-17.10** Provision EKS for the demo and run the bootstrap. **USER approval required** before `terraform apply`.
  - Re-provision with the P14 Terraform, run `aws eks update-kubeconfig`, then follow `docs/cluster-bootstrap.md` unchanged (with the EKS parameters only).
  - **Done when:** the apply completes, and every bootstrap step reports success.
- [ ] **T-17.11** Verify all components on EKS.
  - **Done when** each of these is shown with evidence:
    - the nodes are `Ready`, and all pods in all seven namespaces are ready;
    - all four Argo CD apps are `Synced` and `Healthy`, and the repo connection is `Successful`;
    - `/health` of both apps responds in staging and production;
    - a push to `main` reaches staging through GitOps;
    - Grafana shows live metrics, and Loki returns logs for both teams with team isolation intact;
    - a test alert fires;
    - `kubectl auth can-i` gives the expected allow/deny results;
    - the portal (per PD-14) shows the projects, scans and deployments.
- [ ] **T-17.12** Final demonstration (Part G §2). **USER** records it.
  - **Done when:** all 12 demonstration steps are performed and recorded.
- [ ] **T-17.13** Destroy the demo infrastructure. **USER approval required** before `terraform destroy`.
  - **Done when:** the destroy completes, and the user confirms in the AWS console that no EKS clusters, node groups, NAT gateways, load balancers or EBS volumes are left.
- [ ] **T-17.14** Final deliverables checklist (Part G §3).
  - **Done when:** each of the 18 deliverables has evidence linked in PROGRESS.md.
