# Progress

## Autonomous run (Antigravity)

- **Tasks completed:** T-1.1, T-1.2, T-1.3, T-1.4, T-1.5, T-1.6, T-2.1, T-2.2, T-2.3, T-2.4, T-2.5, T-6.1, T-6.2, T-6.3, T-6.4, T-9.1, T-9.2, T-17.3, T-17.4, T-17.5
- **Tasks skipped:**
  - T-3.1 (blocked: Docker Desktop daemon is stopped)
  - T-3.2 to T-3.5 (skipped: depends on T-3.1; T-3.2 also requires user approval of DATA_MODEL.md)
  - T-4.1 to T-4.6 (skipped: depends on T-3.1 / P3 PostgreSQL)
  - T-5.1 to T-5.6 (skipped: depends on T-3.1 / P3-P4)
  - T-6.5 (skipped: depends on T-3.5 seeded `templates` table and P4 auth)
  - T-7.1 (blocked: USER — GitHub App creation and installation; PD-5)
  - T-7.2 to T-7.7 (skipped: depends on T-7.1 and P3-P5)
  - T-8.1 to T-8.3 (blocked: Docker Desktop daemon is stopped; cannot verify `docker build`/`docker run`)
  - T-9.3 to T-9.5 (skipped: depends on T-7.7 GitHub repos and GitHub Actions runs)
  - T-10.1 to T-10.7 (blocked: `trivy` CLI is not installed; GitHub Actions/GHCR push and DB blocked)
  - T-11.1 to T-11.5 (blocked: `kind` and `helm` CLIs not installed; Docker Desktop daemon stopped)
  - T-12.1 to T-12.3 (blocked: `helm` CLI not installed; depends on P11 kind cluster)
  - T-13.1 to T-13.7 (blocked: T-13.1 USER repo `devops-deployments`, GitHub/Argo CD/kind)
  - T-14.1 to T-14.10 (blocked: T-14.1 USER AWS account, `terraform` and `aws` CLIs not installed, AWS/terraform apply forbidden in autonomous run)
  - T-15.1 to T-15.8 (skipped: depends on P11 kind cluster and `helm`)
  - T-16.1 to T-16.11 (skipped: depends on P3-P5, P11-P15)
  - T-17.1, T-17.2 (skipped: depends on P3, P8-P13, P15-P16)
  - T-17.6 (blocked: PD-13 publishing target, e.g. GitHub Pages / git push)
  - T-17.7 (blocked: USER — record onboarding demonstration)
  - T-17.8 (blocked: requires user review and approval of design diagrams)
  - T-17.9 to T-17.14 (blocked/skipped: depend on P11-P16, USER EKS approvals, and final recordings)
- **Blockers:**
  - **Docker Desktop daemon is not running** (`com.docker.service` is `Stopped`; `docker info` fails with `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`). Action needed: start Docker Desktop manually on Windows before resuming at T-3.1 (PostgreSQL in Docker Compose), P8 (Docker), and P11 (kind).
  - **Missing local CLI tools:** `kind`, `helm`, `trivy`, `terraform`, and `aws` are not installed on PATH. Action needed: install them when ready for P10 (Trivy), P11-P12 (kind, Helm), and P14 (Terraform, AWS CLI).
  - **USER / external account tasks:** T-7.1 (GitHub App), T-10.4 (protect `main`), T-13.1 (`devops-deployments` repo), T-14.1/T-14.8/T-14.10 (AWS account + Terraform apply/destroy approvals), T-16.5 (GitHub `production` Environment), T-17.7/T-17.10/T-17.12/T-17.13 (recordings and final EKS demo).
- **Needs review:**
  - T-1.1: `node`, `npm`, `git`, `docker`, and `docker compose` all printed versions, meeting the "Done when" line, but Docker Desktop daemon itself is not running (recorded in Blockers above).
  - T-1.2 (PD-1): Pinned frontend versions (`react` 19.3.1, `vite` 8.4.2, `typescript` 7.0.2, `react-router-dom` 7.18.7, `axios` 1.22.0, `lucide-react` 1.89.0) in `frontend/package.json` and `docs/ARCHITECTURE.md` §2.
  - T-1.3 (PD-1): Pinned frontend test tools (`vitest` 5.1.2, `@testing-library/react` 16.3.3, `@testing-library/jest-dom` 8.0.0, `jsdom` 31.0.1).
  - T-2.1 (PD-1): Pinned backend dependencies (Express 5.3.0, TypeScript 7.0.2, pg 8.23.1, bcrypt 6.0.0, jsonwebtoken 9.0.3, zod 4.6.7, helmet 9.0.0, express-rate-limit 8.7.5, cors 2.8.6, dotenv 18.0.10, axios 1.22.0, simple-git 4.3.0, vitest 5.1.2, supertest 7.3.2, tsx 4.23.15, nodemon 3.1.14) and `@types/*` packages.
  - T-2.3: Created `backend/.env` from `.env.example` with placeholder values (`change-me`); replace placeholders before using PostgreSQL/auth/GitHub App. Verified gitignored.
  - T-6.1 (PD-1): Pinned Node template dependencies (`express` 5.3.0, `vitest` 5.1.2, `supertest` 7.3.2).
  - T-6.2 (PD-17): Chose Python 3.12 (`3.12.10` locally) in proposed ADR `docs/decisions/0010-python-version.md`; pinned `fastapi==0.166.0`, `uvicorn==0.56.0`, `pytest==9.2.0`, `httpx==0.29.0`.
  - T-6.3 (PD-4): Chose `{{TOKEN}}` syntax (`{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{TEAM_NAME}}`, `{{ENVIRONMENT}}`) in proposed ADR `docs/decisions/0011-template-placeholders.md`.
- **Versions installed:**
  - Node.js `v22.22.2`, npm `11.14.1`, Git `2.51.0.windows.1`, Docker `29.8.0` (build `88096ef`), Docker Compose `v5.5.1`, Python `3.12.10`
  - Frontend: React `19.3.1`, Vite `8.4.2`, TypeScript `7.0.2`, `react-router-dom` `7.18.7`, `axios` `1.22.0`, `lucide-react` `1.89.0`, Vitest `5.1.2`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, `jsdom` `31.0.1`
  - Backend: Express `5.3.0`, TypeScript `7.0.2`, `pg` `8.23.1`, `bcrypt` `6.0.0`, `jsonwebtoken` `9.0.3`, `zod` `4.6.7`, `helmet` `9.0.0`, `express-rate-limit` `8.7.5`, `cors` `2.8.6`, `dotenv` `18.0.10`, `axios` `1.22.0`, `simple-git` `4.3.0`, Vitest `5.1.2`, Supertest `7.3.2`, `tsx` `4.23.15`, `nodemon` `3.1.14`
  - Node template: Express `5.3.0`, Vitest `5.1.2`, Supertest `7.3.2`
  - Python template: Python `3.12.10`, FastAPI `0.166.0`, Uvicorn `0.56.0`, pytest `9.2.0`, httpx `0.29.0` (in gitignored `.venv`)
  - Docs: `mkdocs` `1.6.1`, `mkdocs-material` `9.8.2` (in gitignored `docs-venv`)
- **Services required to run:** Docker Desktop (not currently running).

## Current state (keep it to 10 lines or fewer; overwrite each session)

- **Priority:** P3 (next unblocked priority once Docker Desktop is started). **Last completed:** T-17.5 (all unblocked autonomous tasks done). **Next task:** T-3.1, PostgreSQL in Docker Compose (after starting Docker Desktop).
- **Tasks done:** 20 of 113. **Priorities done:** 2 of 17.
- **Foundation:** docs, Claude Code config and the empty folder structure were created on 2026-12-02 (`aa1f280`).
- **Blockers:** Docker Desktop daemon is stopped (blocks P3, P8, P11+ until started).
- **Cloud resources running:** none.

## Log (newest first)

<!-- Add one entry per completed task:
### YYYY-MM-DD: T-x.y <title>
- Done: ...
- Files: ...
- Verification: <command> -> <result>
- Decisions/ADRs: ...
- Notes for next session: ...
-->

### 2026-12-09: T-17.5 `docs/onboarding.md`
- Done: Created `docs/onboarding.md` covering all 13 onboarding topics from guide Step 25.1. No more unblocked tasks remain in this autonomous run.
- Files: `docs/onboarding.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `.\docs-venv\Scripts\mkdocs.exe build` succeeded with 0 nav warnings; `mkdocs serve` returned HTTP 200 on `/onboarding/` (29,940 bytes).
- Decisions/ADRs: none
- Notes for next session: Start Docker Desktop and resume at T-3.1 (PostgreSQL in Docker Compose), then review proposed ADRs 0010 and 0011 and `backend/.env` placeholders.

### 2026-12-09: T-17.4 Portal pages in `docs/`
- Done: Created all 11 MkDocs portal pages (`index.md`, `installation.md`, `developer-guide.md`, `project-creation.md`, `docker-guide.md`, `ci-cd-guide.md`, `kubernetes-guide.md`, `monitoring-guide.md`, `security-guide.md`, `troubleshooting.md`, `faq.md`) with Architecture pointing to `docs/ARCHITECTURE.md`.
- Files: `docs/{index,installation,developer-guide,project-creation,docker-guide,ci-cd-guide,kubernetes-guide,monitoring-guide,security-guide,troubleshooting,faq}.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `.\docs-venv\Scripts\mkdocs.exe build` succeeded; `mkdocs serve` returned HTTP 200 for all 12 nav routes (`/`, `/installation/`, `/ARCHITECTURE/`, `/developer-guide/`, `/project-creation/`, `/docker-guide/`, `/ci-cd-guide/`, `/kubernetes-guide/`, `/security-guide/`, `/monitoring-guide/`, `/troubleshooting/`, `/faq/`).
- Decisions/ADRs: none
- Notes for next session: Start T-17.5 (`docs/onboarding.md`).

### 2026-12-09: T-17.3 MkDocs
- Done: Created gitignored `docs-venv`, installed `mkdocs==1.6.1` and `mkdocs-material==9.8.2`, created root `mkdocs.yml` pointing to `docs/` with the Material theme, search plugin, and Step 24.4 navigation (keeping internal specs out of nav and pointing Architecture to `ARCHITECTURE.md`), and pinned versions in `docs/ARCHITECTURE.md` §2.
- Files: `mkdocs.yml`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md` (plus gitignored `docs-venv/`)
- Verification: `.\docs-venv\Scripts\mkdocs.exe serve -a 127.0.0.1:8000` -> built in 3.24s, `/ARCHITECTURE/` returned HTTP 200, `/search/search_index.json` returned HTTP 200 (232 KB).
- Decisions/ADRs: none
- Notes for next session: Start T-17.4 (create the 11 portal pages in `docs/`).

### 2026-12-09: T-9.2 Python template `.github/workflows/ci.yml`
- Done: Created `templates/python-template/.github/workflows/ci.yml` running on PRs to `main` (Python 3.12 setup per ADR 0010, `pip install -r requirements.txt`, `pytest`, Docker build check with no publishing, least-privilege `contents: read`, pinned `actions/checkout@v4` and `actions/setup-python@v5`).
- Files: `templates/python-template/.github/workflows/ci.yml`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: PyYAML parse + structure check passed; `cd backend; npm test` -> 9 passed; reviewed against `docs/CONVENTIONS.md` §6.
- Decisions/ADRs: none
- Notes for next session: T-9.3 to T-17.2 are blocked/skipped (missing `trivy`/`kind`/`helm`/`terraform`/`aws`, Docker Desktop stopped, USER GitHub/AWS steps); proceed to T-17.3 (MkDocs).

### 2026-12-09: T-9.1 Node template `.github/workflows/ci.yml`
- Done: Created `templates/node-template/.github/workflows/ci.yml` running on PRs to `main` (Node 22 setup, `npm ci`, `npm test`, Docker build check with no publishing, least-privilege `contents: read`, pinned `actions/checkout@v4` and `actions/setup-node@v4`).
- Files: `templates/node-template/.github/workflows/ci.yml`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: PyYAML parse + structure check passed; `cd backend; npm test` -> 9 passed (verified `projectGenerator` replaces `{{PROJECT_NAME}}` while keeping `${{ github.sha }}`); reviewed against `docs/CONVENTIONS.md` §6.
- Decisions/ADRs: none
- Notes for next session: Start T-9.2 (Python template `.github/workflows/ci.yml`).

### 2026-12-09: T-6.4 `services/projectGenerator.ts`
- Done: Implemented `backend/src/services/projectGenerator.ts` with project name validation, filtered template copying, `{{TOKEN}}` replacement, unreplaced-placeholder check, and temp directory cleanup, plus Vitest tests in `projectGenerator.test.ts`.
- Files: `backend/src/services/projectGenerator.ts`, `backend/src/services/projectGenerator.test.ts`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd backend; npx tsc --noEmit; npm test` -> 3 test files / 9 tests passed (4 new generator tests: invalid name rejected, unknown template rejected, Node and Python templates generated with 0 unreplaced placeholders and temp dirs deleted).
- Decisions/ADRs: none
- Notes for next session: T-6.5, P7, and P8 are blocked/skipped; proceed to T-9.1 (Node template `.github/workflows/ci.yml`).

### 2026-12-09: T-6.3 Template placeholders
- Done: Decided PD-4 (`{{TOKEN}}` syntax: `{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{TEAM_NAME}}`, `{{ENVIRONMENT}}`), wrote proposed ADR 0011, documented placeholders in `docs/CONVENTIONS.md` §4, and added them to both templates.
- Files: `docs/decisions/0011-template-placeholders.md`, `docs/CONVENTIONS.md`, `templates/node-template/{package.json,src/app.js,README.md}`, `templates/python-template/{app/main.py,README.md}`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `templates/node-template`: `npm test` -> 2 passed; `templates/python-template`: `pytest` -> 2 passed.
- Decisions/ADRs: `docs/decisions/0011-template-placeholders.md` (PD-4, Proposed — chosen during autonomous run, needs review).
- Notes for next session: Start T-6.4 (`backend/src/services/projectGenerator.ts`).

### 2026-12-09: T-6.2 Python template
- Done: Created `templates/python-template` (`app/main.py`, `app/__init__.py`, `tests/test_health.py`, `requirements.txt`, `pytest.ini`, `README.md`) with FastAPI on port 8001, created gitignored `.venv` with pinned packages, and wrote proposed ADR 0010 for PD-17.
- Files: `templates/python-template/*`, `docs/decisions/0010-python-version.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd templates/python-template; .\.venv\Scripts\pytest.exe` -> 2 passed; Uvicorn on port 8001 -> `GET http://localhost:8001/health` returned `{"status":"ok","service":"python-template"}` and `/api/info` returned 200.
- Decisions/ADRs: `docs/decisions/0010-python-version.md` (PD-17, Proposed — chosen during autonomous run, needs review).
- Notes for next session: Start T-6.3 (template placeholders + PD-4 ADR).

### 2026-12-09: T-6.1 Node.js template
- Done: Created `templates/node-template` (`src/app.js`, `src/server.js`, `tests/health.test.js`, `package.json`, `README.md`) following CONVENTIONS §4 and ADR 0009 (app/server split so tests never open port 3000). Skipped P3-P5 because Docker Desktop daemon is stopped.
- Files: `templates/node-template/*`, `docs/TESTING.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd templates/node-template; npm test` -> 2 passed without opening port 3000; `npm start` -> `GET http://localhost:3000/health` returned `{"status":"ok","service":"node-template"}` and `/api/info` returned 200.
- Decisions/ADRs: PD-1 Node template versions pinned in `docs/ARCHITECTURE.md` §2.
- Notes for next session: Start T-6.2 (Python FastAPI template + PD-17 ADR).

### 2026-12-09: T-2.5 Connect the frontend to the backend
- Done: Wired `Dashboard.tsx` to `GET /api/health` via `src/services/api.ts`, displaying an `API running` / `API unavailable` status badge, and added RTL tests. P2 complete.
- Files: `frontend/src/pages/Dashboard.tsx`, `frontend/src/pages/Dashboard.test.tsx`, `frontend/src/index.css`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd frontend; npm test; npm run build` -> 4 tests passed, build succeeded; with both servers running (`:5173` and `:5000`), `GET http://localhost:5000/api/health` with `Origin: http://localhost:5173` returned HTTP 200, `Access-Control-Allow-Origin: http://localhost:5173`, and `{"status":"success","message":"DevOps Platform API is running"}`.
- Decisions/ADRs: none
- Notes for next session: T-3.1 requires Docker Desktop daemon running; check if Docker Desktop is up, otherwise record blocker and continue with unblocked tasks.

### 2026-12-09: T-2.4 404 handler, error handler and rate limiting
- Done: Added `AppError`, `apiRateLimiter` on `/api`, `notFoundHandler` (404 JSON), and `errorHandler` (500 JSON without stack traces) following `docs/API.md` §2 and `docs/CONVENTIONS.md` §2, plus Supertest tests.
- Files: `backend/src/utils/AppError.ts`, `backend/src/middleware/rateLimiter.ts`, `backend/src/middleware/notFoundHandler.ts`, `backend/src/middleware/errorHandler.ts`, `backend/src/middleware/errorHandler.test.ts`, `backend/src/app.ts`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd backend; npx tsc --noEmit; npm test` -> 2 test files / 5 tests passed.
- Decisions/ADRs: none
- Notes for next session: Start T-2.5 (connect frontend dashboard to `/api/health`).

### 2026-12-09: T-2.3 Express server with the health endpoint
- Done: Configured `helmet`, `cors({ origin: FRONTEND_URL })`, `express.json()`, and `GET /api/health`; added Supertest test `src/routes/health.test.ts`; created gitignored `backend/.env` from `.env.example` with placeholder values.
- Files: `backend/src/app.ts`, `backend/src/routes/healthRoutes.ts`, `backend/src/routes/health.test.ts`, `docs/TASKS.md`, `docs/PROGRESS.md` (plus gitignored `backend/.env`)
- Verification: `cd backend; npx tsc --noEmit; npm test` -> 1 passed; `npm run dev` logged `Backend running on port 5000`; `Invoke-RestMethod http://localhost:5000/api/health` -> `{"status":"success","message":"DevOps Platform API is running"}`.
- Decisions/ADRs: none
- Notes for next session: Start T-2.4 (404 handler, error handler, and rate limiting).

### 2026-12-09: T-2.2 Backend structure
- Done: Created `backend/src/{config,controllers,middleware,models,routes,services,utils}`, `src/app.ts`, and `src/server.ts`, and set `rootDir: "src"` in `backend/tsconfig.json`.
- Files: `backend/src/app.ts`, `backend/src/server.ts`, `backend/tsconfig.json`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `Get-ChildItem backend\src` matches ARCHITECTURE §4; `cd backend; npx tsc --noEmit; npm run build` -> exited 0.
- Decisions/ADRs: none
- Notes for next session: Start T-2.3 (Express server with `/api/health`).

### 2026-12-09: T-2.1 Initialise the backend
- Done: Removed `backend/.gitkeep`, ran `npm init -y`, installed all guide + ADR 0002 packages and `@types/*` with exact versions, added `tsconfig.json`, `vitest.config.mts`, and `dev`/`build`/`start`/`test` scripts, and pinned versions in `docs/ARCHITECTURE.md` §2.
- Files: `backend/package.json`, `backend/package-lock.json`, `backend/tsconfig.json`, `backend/vitest.config.mts`, `CLAUDE.md`, `docs/TESTING.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd backend; npx tsc --noEmit; npm test` -> both exited 0 cleanly (0 tests).
- Decisions/ADRs: PD-1 backend versions pinned in `docs/ARCHITECTURE.md` §2.
- Notes for next session: Start T-2.2 (backend folder structure + `src/app.ts` and `src/server.ts`).

### 2026-12-09: T-1.6 Dashboard layout
- Done: Built the six dashboard widgets (Total Projects, Total Teams, Active Deployments, Failed Deployments, Recent Project Activities, Deployment Status) with placeholder values and added an RTL test verifying all six widget labels. P1 complete.
- Files: `frontend/src/pages/Dashboard.tsx`, `frontend/src/pages/Dashboard.test.tsx`, `frontend/src/index.css`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd frontend; npm test; npm run build` -> 2 test files / 3 tests passed, TypeScript + Vite build succeeded.
- Decisions/ADRs: none
- Notes for next session: Start P2 with T-2.1 (initialise the Node.js backend).

### 2026-12-09: T-1.5 Main layout, sidebar and routes
- Done: Created `Sidebar.tsx`, `MainLayout.tsx`, all 13 placeholder pages per ARCHITECTURE §6, configured React Router routes in `App.tsx`, and added RTL navigation tests in `App.test.tsx`.
- Files: `frontend/src/components/Sidebar.tsx`, `frontend/src/layouts/MainLayout.tsx`, `frontend/src/pages/*.tsx` (13 files), `frontend/src/App.tsx`, `frontend/src/App.test.tsx`, `frontend/src/index.css`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd frontend; npm test; npm run build` -> 2 tests passed (all 9 sidebar links render and open their pages), TypeScript + Vite build succeeded.
- Decisions/ADRs: none
- Notes for next session: Start T-1.6 (dashboard layout with 6 widgets).

### 2026-12-09: T-1.4 Create frontend folders and API service
- Done: Created `frontend/src/{components,pages,layouts,services,context}` and `frontend/src/services/api.ts` configured with `baseURL: "http://localhost:5000/api"`.
- Files: `frontend/src/services/api.ts`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd frontend; npm run build; npm test` -> TypeScript + Vite build succeeded, 1 test passed.
- Decisions/ADRs: none
- Notes for next session: Start T-1.5 (main layout, sidebar and routes).

### 2026-12-09: T-1.3 Set up Vitest and React Testing Library
- Done: Installed `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, and `jsdom` with exact versions, added `vitest.config.ts`, `src/test/setup.ts`, `src/App.test.tsx`, and `"test": "vitest run"`, and recorded the test command in `CLAUDE.md` and `docs/TESTING.md`.
- Files: `frontend/package.json`, `frontend/package-lock.json`, `frontend/vitest.config.ts`, `frontend/src/test/setup.ts`, `frontend/src/App.test.tsx`, `CLAUDE.md`, `docs/TESTING.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `cd frontend; npm test` -> 1 test file passed, 1 test passed; `npm run build` -> passed.
- Decisions/ADRs: PD-1 test versions pinned in `docs/ARCHITECTURE.md` §2.
- Notes for next session: Start T-1.4 (create frontend folders and `src/services/api.ts`).

### 2026-12-09: T-1.2 Scaffold the Vite React + TypeScript app
- Done: Removed `frontend/.gitkeep`, scaffolded Vite `react-ts` template, installed `axios`, `react-router-dom`, and `lucide-react`, pinned exact versions in `frontend/package.json` and `docs/ARCHITECTURE.md` §2.
- Files: `frontend/*`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `npm run dev -- --port 5173 --strictPort` -> Vite v8.4.2 ready in 611 ms, `Invoke-WebRequest http://localhost:5173` returned HTTP 200.
- Decisions/ADRs: PD-1 frontend versions pinned in `docs/ARCHITECTURE.md` §2.
- Notes for next session: Start T-1.3 (set up Vitest and React Testing Library).

### 2026-12-09: T-1.1 Verify the development environment
- Done: Verified Node.js, npm, Git, Docker CLI, and Docker Compose versions and recorded them here.
- Files: `docs/TASKS.md`, `docs/PROGRESS.md`
- Verification: `node --version; npm.cmd --version; git --version; docker --version; docker compose version` -> `v22.22.2`, `11.14.1`, `git version 2.51.0.windows.1`, `Docker version 29.8.0, build 88096ef`, `Docker Compose version v5.5.1`. `docker info` failed because Docker Desktop daemon (`com.docker.service`) is stopped.
- Decisions/ADRs: none
- Notes for next session: Start T-1.2 (scaffold Vite React + TypeScript app in `frontend/`). Note Docker Desktop must be started by the user before P3 (T-3.1).
