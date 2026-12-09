# 0013: Secure Admin seed procedure (PD-3)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

ADR 0004 forbids public registration (`POST /api/auth/register`) and requires the initial platform Administrator to be created by a secure seed procedure without storing passwords in Git, logs, or `database/schema.sql` (PD-3).

## Decision

1. Provide a standalone TypeScript CLI script `backend/src/utils/seedAdmin.ts`, invoked via `cd backend; npm run seed:admin`.
2. Supply inputs through environment variables only (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional `ADMIN_NAME` defaulting to `Platform Administrator`). `ADMIN_PASSWORD` must be at least 12 characters and is never printed to stdout/stderr or committed to Git.
3. Hash the password with `bcrypt` (cost factor `12`) and insert one row with `platform_role = 'Admin'` and `is_active = TRUE`.
4. **Idempotency:** if any user with `platform_role = 'Admin'` or matching `email` already exists, the script skips insertion and exits cleanly without creating a duplicate.

## Consequences

- `.env.example` documents `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` with placeholder values.
- Re-running `npm run seed:admin` is safe and idempotent.

## Alternatives rejected

- Hardcoding an initial Admin row in `database/schema.sql`. Rejected because credentials and hashes must never live in version control (ADR 0004).
- Interactive TTY prompt only. Rejected because an env-var CLI is scriptable, testable, and works reliably in non-interactive PowerShell sessions.
