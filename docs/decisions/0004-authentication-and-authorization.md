# 0004: Authentication and authorisation from the start; no public registration

- **Status:** Accepted (user approval, 2026-12-02). **Decision §3 superseded by ADR 0007** (two-level role model). §1 and §2 remain in force.
- **Date:** 2026-12-02

## Context

The guide lists `POST /api/auth/register` (Step 4.6), but Stage 22 has the Administrator creating users. Part H places RBAC at priority 16, yet Step 20.3 requires every protected backend operation to check identity, role and ownership.

## Decision

1. **No public registration.** `POST /api/auth/register` is not implemented.
   - The first Admin is created by a secure seed/setup procedure (T-4.1; details in PD-3). The password is never stored in git or in `schema.sql`.
   - The Admin creates every other user (`POST /api/users`) and assigns roles and teams.
2. **Checks from the start.** From P4 onwards, every protected route applies authentication (401), a role check (403) and a team/project ownership check (403).
   - P16 adds Kubernetes RBAC, the full Step 22.5 isolation test suite, and the environments. It does not introduce platform RBAC for the first time.
3. **Roles** are `Admin`, `Team Lead` and `Developer`. A Team Lead manages only the teams they are a member of.

## Consequences

- Every protected endpoint needs 401 and 403 tests (`docs/API.md` §4).
- Login is the only public endpoint besides health. It is rate-limited.

## Alternatives rejected

- Public registration with an approval step. Rejected as unnecessary for a closed internal platform.
- Adding RBAC only at P16. Rejected because it would leave insecure endpoints for most of the project and contradicts Step 20.3.
