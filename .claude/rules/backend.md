---
paths:
  - "backend/**"
  - "database/**"
---

# Backend rules (Node.js + Express + TypeScript + PostgreSQL)

Read `docs/API.md` before adding or changing an endpoint, and `docs/DATA_MODEL.md` before touching SQL or `database/schema.sql`.

- **Layering:** `routes/` wires URLs to `controllers/`. Controllers validate input (zod) and call `services/`. Only services and `models/` talk to PostgreSQL, through `src/config/database.ts`. No SQL in routes or controllers.
- **Authentication:** every route except `GET /api/health` and `POST /api/auth/login` uses the `authenticate` middleware.
  - It loads the user from the DB on every request.
  - A missing, invalid, expired or revoked JWT, or a deactivated user, gets 401.
- **Two-level roles (ADR 0007):**
  - `users.platform_role` is `Admin` or `User`.
  - `team_members.membership_role` is `Team Lead` or `Developer`, valid only for that team.
- **Authorisation on every protected route:**
  - Admin-only operations check `platform_role = Admin` from the DB.
  - Team-scoped operations resolve the resource's owning team and read the caller's **current** membership and `membership_role` for **that team** from the DB. Not a member, or the wrong team role, gets 403. Admin bypasses this check.
  - Never authorise from a role stored in the JWT alone. A role in another team never grants access.
  - Hiding a button in the frontend is never enough.
- **Membership rules:**
  - Only an Admin assigns `Team Lead` or changes team roles.
  - A Team Lead adds and removes only `Developer`s of their own team. They cannot change or remove their own membership.
  - Team endpoints never change `platform_role`.
- **No public registration.** Users are created only by an Admin (`POST /api/users`). The first Admin comes from the seed/setup procedure (T-4.1).
- **Logout and token lifetime** follow PD-2 / ADR 0008. Client-side token removal is not revocation.
- **Secrets:**
  - Passwords are hashed with bcrypt. Never log or return password hashes, JWTs, GitHub tokens or private keys.
  - All secrets and connection strings come from environment variables (`backend/.env`, documented in the root `.env.example`). Never hard-code them. If you add a variable, add it to `.env.example` in the same change.
- **SQL:** use parameterised queries (`pg` placeholders `$1, $2`), never string-concatenated SQL.
- **Audit:** security-relevant actions (login, logout, failed login, user/team/member changes, project requests) are **inserted** into `audit_logs`. Audit rows are never updated or deleted.
- **Project creation** follows the `project_jobs` state machine in DATA_MODEL §6. A failed job never creates a `projects` row.
- **Errors:** use the JSON shape in `docs/API.md` §2. Do not leak stack traces.
- **Tests:** Vitest for units, Supertest for HTTP routes (import the Express `app` without starting the listener). Every new protected route gets the cases in `docs/API.md` §4.
- **Network:** the backend port is 5000. The CORS origin comes from `FRONTEND_URL` (http://localhost:5173 locally).
