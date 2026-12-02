# API specification (platform backend)

Source:
- Guide Steps 4.3, 4.6, 13.3-13.4, 14.1-14.2, 16.5, 17.5, 20.2-20.3, 22.5 and 23.2.
- ADR 0004: no public registration; checks from the start.
- ADR 0007: platform role and team role.

Read this file before adding or changing an endpoint. Any change to an endpoint updates this file in the same commit.

- **Base URL:** `http://localhost:5000/api`
- **Request bodies:** JSON, validated with zod.
- **Authentication:** `Authorization: Bearer <JWT>`

## 1. Access rules

**Roles (ADR 0007):**
- **Platform role** (`users.platform_role`): `Admin` or `User`. An Admin has global permissions.
- **Team role** (`team_members.membership_role`): `Team Lead` or `Developer`. It applies **only in the context of that team**.

Every protected request runs these checks in this order:

1. **Authenticate.** A missing, malformed, expired, invalid or revoked JWT gives `401`. So does a user who is deactivated or no longer exists.
   - The JWT identifies the user (and, if PD-2 chooses it, carries a token version).
   - The backend loads the user from the database on every request.
   - **The role is never taken from the JWT alone.**
2. **Platform role.** Admin-only operations require `platform_role = Admin`, read from the database. Anyone else gets `403`.
3. **Team context.** For any team-scoped resource (team, member, project, job, deployment, scan), the backend:
   - finds the owning team;
   - **reads the caller's current membership and `membership_role` for that team from the database**;
   - returns `403` if the caller is not a member, or lacks the required team role. Admin bypasses this check.
   - A role the caller holds in another team never grants access here.

Hiding UI elements is never a substitute for these checks.

**Notation:** `TL(team)` = Team Lead of the owning team. `Member(team)` = Team Lead or Developer of the owning team.

## 2. Responses and errors

| Case | Status | Body |
| --- | --- | --- |
| Success | 200 / 201 | `{ "status": "success", "data": ... }` (health keeps its guide body) |
| Accepted async job | 202 | `{ "status": "success", "data": { "jobId": ... } }` |
| No content (logout, delete) | 204 | (empty) |
| Validation failed | 400 | `{ "status": "error", "message": "...", "errors": [ ... ] }` |
| Not authenticated, or invalid login | 401 | `{ "status": "error", "message": "Authentication required" }` (login failure: `"Invalid credentials"`; never reveal which part is wrong) |
| Forbidden (platform role, team role or not a member) | 403 | `{ "status": "error", "message": "Forbidden" }` |
| Not found | 404 | `{ "status": "error", "message": "Not found" }` |
| Conflict (duplicate name or member, active job with the same name) | 409 | `{ "status": "error", "message": "..." }` |
| Too many requests (`express-rate-limit`) | 429 | `{ "status": "error", "message": "..." }` |
| Server or dependency failure (e.g. DB down, TC-12) | 500 / 503 | `{ "status": "error", "message": "..." }`, with no stack traces |

Field names inside `data` are finalised in each endpoint's task.

**401 vs 403:**
- `401`: who you are is unknown or no longer valid (no token, a bad token, a revoked or expired token, a deactivated user).
- `403`: you are known but not allowed (wrong platform role, not a member of the team, or the wrong team role).

## 3. Endpoints

**Access column:** `Public` = no token needed. `Any` = any authenticated user. `Admin` = platform Admin.

### Health

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Public | Returns `{ "status": "success", "message": "DevOps Platform API is running" }` (Step 4.3). From T-3.4 it also reports the database status, and reports a failure when PostgreSQL is down (TC-12). | T-2.3, T-3.4 |

### Authentication

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | Public | Body `{ email, password }`. 200 + JWT + user summary (platform role and team memberships). Wrong credentials give 401 (TC-07). Rate-limited. Audit logged. | T-4.2 |
| POST | `/api/auth/logout` | Any | 204. Audit logged. Behaviour depends on PD-2 (see below). | T-4.3 |
| GET | `/api/auth/me` | Any | Current user, platform role, and team memberships with their roles (from the DB). | T-4.3 |

There is **no `POST /api/auth/register`** (ADR 0004). Accounts come from the Admin seed procedure and from `POST /api/users`.

**Logout and token lifetime (PD-2, decided at the start of T-4.2):**
- **Client-side token removal:** the portal deletes its stored token. This alone does **not** invalidate the token. A copied token stays valid until it expires.
- **Server-side revocation:** the backend rejects the token after logout. Options:
  - (a) `users.token_version`: bump it on logout, and reject any token whose version is old. This also logs out every session of the user.
  - (b) A denylist of token IDs (`jti`) kept until each token expires.
- **Recommendation:** short-lived tokens (lifetime chosen in T-4.2) plus option (a). The authenticate step already loads the user from the DB, so the check costs nothing extra and needs no extra table.
- **Required test (T-4.3):** reusing a token after logout returns **401** if server-side revocation is chosen. If client-side removal only is chosen, the test documents that the token stays valid until expiry, and ADR 0008 is updated to accept that risk.

### Users

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/users` | Admin: full list. A Team Lead of any team: a reduced list (`id`, `name`, `email` of active users), used to pick new members. | List users. Developers get 403. | T-5.1 |
| POST | `/api/users` | Admin | Create `{ name, email, password, platformRole }` (`Admin` or `User`). Duplicate email gives 409. Team membership is assigned separately. | T-5.1 |
| GET | `/api/users/:userId` | Admin, or the user themself | User details and memberships. | T-5.1 |
| PATCH | `/api/users/:userId` | Admin | Update `name`, `platformRole` or `isActive` (deactivate instead of delete). An Admin cannot remove their own Admin role or deactivate themself. | T-5.1 |

### Teams and team members

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/teams` | Any | Admin sees all teams; others see the teams they are members of. | T-5.2 |
| POST | `/api/teams` | Admin | Create `{ name, description }`. | T-5.2 |
| GET | `/api/teams/:teamId` | Admin; Member(team) | Team details. | T-5.2 |
| PATCH | `/api/teams/:teamId` | Admin | Update a team. | T-5.2 |
| GET | `/api/teams/:teamId/members` | Admin; Member(team) | Members with their `membership_role`. | T-5.3 |
| POST | `/api/teams/:teamId/members` | Admin; TL(team) | Body `{ "userId": 3, "role": "Team Lead" }`. `role` is `Team Lead` or `Developer`. See the rules below. | T-5.3 |
| PATCH | `/api/teams/:teamId/members/:userId` | Admin | Change a member's team role `{ "role": "Developer" }`. | T-5.3 |
| DELETE | `/api/teams/:teamId/members/:userId` | Admin; TL(team) | Remove a member. See the rules below. | T-5.3 |

**Membership rules (ADR 0007):**
- **Only an Admin can assign any team role.** That means adding a member as `Team Lead`, or changing a role through PATCH.
- A Team Lead can add users to **their own team as `Developer` only**. A request with `"role": "Team Lead"` from a Team Lead gives 403.
- A Team Lead can remove **Developers** of their own team. They cannot remove another Team Lead, and cannot remove or change **their own** membership (403).
- Team endpoints can never grant `Admin`. The platform role changes only via `PATCH /api/users/:userId` by an Admin.
- Any Team Lead request for another team gives 403 (Alpha Team Lead on Beta; Step 22.5).
- A duplicate member gives 409.

### Templates

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/templates` | Any | `node-template` (Node.js REST API / Express) and `python-template` (Python REST API / FastAPI). | T-6.5 |

### Projects and project creation jobs

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/projects` | Any | Admin sees all projects; others see projects of the teams they belong to. Only completed projects are included. | T-7.4 |
| POST | `/api/projects` | Admin; Member(`teamId`) | Body: `{ "name": "customer-management", "teamId": 1, "template": "node-template", "description": "...", "visibility": "...", "environment": "staging" }`. Validates the input and stores the **whole request** in `project_jobs`. Returns **202** `{ jobId }`. Not a member of `teamId` gives 403. An existing project or active job with the same name gives 409. | T-7.4 |
| GET | `/api/project-jobs` | Any | Job history, including `Failed` jobs. Admin sees all; others see the jobs of their teams. | T-7.4 |
| GET | `/api/project-jobs/:jobId` | Admin; Member(job's team) | Status (`Pending`, `Generating`, `Creating repository`, `Pushing files`, `Completed`, `Failed`), `failedStep`, sanitised error, and `projectId` once completed. | T-7.4 |
| GET | `/api/projects/:projectId` | Admin; Member(team) | Project details. | T-7.4 |
| PATCH | `/api/projects/:projectId` | Admin; Member(team) | Update the description. A Beta Developer on an Alpha project gets 403 (Step 22.5). | T-7.4 |
| GET | `/api/projects/:projectId/repository` | Admin; Member(team) | Repository name, URL, default branch, latest commit and CI/Actions status (Step 13.4, via `githubService`). | T-7.6, T-9.5 |
| GET | `/api/projects/:projectId/security-scans` | Admin; Member(team) | Scan history (see Security scans below). | T-10.6 |

### Deployments and environments

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/environments` | Any | `staging`, `production`. | T-13.7 |
| GET | `/api/deployments` | Any (filtered to own teams; Admin sees all) | Deployment history (Step 4.6). | T-13.7 |
| GET | `/api/deployments/:deploymentId` | Admin; Member(team) | Application, team, image version (SHA), environment, status, deployment time, Argo CD sync status (Step 17.5). | T-13.7 |

### Security scans

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/security-scans` | Any (filtered to own teams; Admin sees all) | The latest scan per project. Fields: project name, `commitSha`, `imageRef`, `imageDigest`, `scannedAt` (last scan date), `scannerVersion`, `scanStatus`, the critical, high, medium, low and unknown counts and their total, `policyResult` (`passed` or `blocked`), `workflowRunUrl` and `reportRef` (Step 16.5, DATA_MODEL §7). | T-10.6 |

How scan and deployment data reach the database is **PD-9**. The intended direction is that the backend **pulls** them; there is no public write endpoint (`docs/ARCHITECTURE.md` §12). If an internal write path is ever needed, it is added to this file in T-10.6 or T-13.7 before it is implemented.

### Dashboard and audit

| Method | Path | Access | Description | Task |
| --- | --- | --- | --- | --- |
| GET | `/api/dashboard/summary` | Any (scoped to own teams; Admin sees all) | Total projects, teams and developers (members whose team role is `Developer`); active, successful and failed deployments; recent activity; team-wise status (Steps 3.4, 22.6). | T-5.6, T-16.8 |
| GET | `/api/audit-logs` | Admin | User activity log (read-only; audit events are never modified). | T-4.5 |

## 4. Mandatory tests per endpoint

Every protected endpoint needs these Supertest tests:

- No token gives 401.
- A wrong platform role gives 403, where the endpoint is Admin-only.
- A non-member of the owning team gives 403.
- The wrong team role gives 403, where a Team Lead is required.
- A role held in **another** team gives 403. For example, a user who is Team Lead of Alpha and Developer of Beta cannot add members to Beta.
- A changed membership takes effect immediately. A user removed from a team gets 403 on their next request, even with the same JWT.
- A happy-path test.

Auth-specific tests are in `docs/TESTING.md` §2 (including reuse of a token after logout). The Step 22.5 isolation matrix is automated in T-16.1.
