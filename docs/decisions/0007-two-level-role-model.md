# 0007: Two-level role model (platform role and team role)

- **Status:** Accepted (user approval, 2026-12-02)
- **Date:** 2026-12-02
- **Supersedes:** ADR 0004, Decision §3 only. ADR 0004 §1 (no public registration) and §2 (checks from the start) remain in force.

## Context

ADR 0004 §3 defined a single role per user (Admin, Team Lead, Developer). A user can belong to more than one team, so a single global "Team Lead" role cannot say *which* team they lead. A role carried only in the JWT also goes stale when membership changes. An external review of the foundation raised both problems.

## Decision

1. **Platform role:** `users.platform_role` is `Admin` or `User`.
   - An Admin has global platform permissions.
   - Only an Admin can change a platform role, via `PATCH /api/users/:userId`.
2. **Team role:** `team_members.membership_role` is `Team Lead` or `Developer`.
   - It is valid only for that team, and a user may hold different roles in different teams.
3. **Membership management:**
   - `POST /api/teams/:teamId/members` takes `{ "userId": 3, "role": "Team Lead" }`.
   - Only an Admin can assign any team role (adding as Team Lead, or changing roles).
   - A Team Lead can add and remove **Developers** of their own team. They cannot assign the Team Lead role or Admin, cannot remove another Team Lead, and cannot change or remove their own membership.
4. **Authorisation in team context:**
   - For every team-scoped operation, the backend resolves the owning team and reads the caller's **current** membership and team role from the database.
   - The JWT only identifies the user. It is never the sole source of a role.
   - A user removed from a team loses access on their next request.

## Consequences

- DATA_MODEL, API, ARCHITECTURE, PRD, TASKS (T-4.4, T-5.1, T-5.3, T-5.5, T-16.6), the backend rule file and CLAUDE.md were updated in the same change.
- There is one extra membership query per team-scoped request. This is acceptable at FYP scale.
- "Total developers: 4" (Step 22.6) counts memberships whose team role is `Developer`.

## Alternatives rejected

- A single global role per user (ADR 0004 §3). Rejected because it is ambiguous for multi-team users.
- Roles only inside the JWT. Rejected because they go stale after membership changes, until the token expires.
