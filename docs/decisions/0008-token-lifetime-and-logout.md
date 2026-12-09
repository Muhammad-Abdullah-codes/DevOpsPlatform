# 0008: Token lifetime and logout behaviour

- **Status:** Proposed — chosen during autonomous run, needs review (PD-2 selected in T-4.2: `JWT_EXPIRES_IN=2h` + `users.token_version` server-side revocation).
- **Date:** 2026-12-09 (originally drafted 2026-12-02)

## Context

The guide requires JWT authentication and "logout" (Steps 1.4, 20.2) but does not say what logout means for a stateless JWT.

**Client-side token removal** (the portal deletes its stored token) does **not** invalidate the token. Anyone holding a copy can use it until it expires.

**Server-side revocation** makes the backend reject the token after logout. Because `authenticate` already loads the user from the database on every request (ADR 0007), a revocation check adds almost no cost.

## Proposed decision (recommendation)

1. **Short-lived access tokens.** The exact lifetime is chosen in T-4.2 (a value in the range of tens of minutes to a few hours suits a demo platform). There are no refresh tokens unless a later ADR adds them.
2. **Server-side revocation via `users.token_version`:**
   - The JWT carries the user's current token version.
   - `POST /api/auth/logout` increments it, which logs out all of that user's sessions.
   - `authenticate` rejects tokens with an older version (401).
   - Deactivating a user also blocks their tokens (401).
3. The portal also removes its stored token on logout (client-side removal). **Frontend token storage (T-4.6):** stored in `sessionStorage` (`devops_platform_token`) so closing the browser tab clears the token automatically.
4. **Test (T-4.3):** reusing a token after logout returns **401**.

## Alternative to decide between

- **A `jti` denylist table** (revoked token IDs kept until expiry). This allows per-session logout, but it adds a table and cleanup work.
- **Client-side removal only.** This is the simplest option, but a logged-out token stays valid until expiry. If chosen, this ADR must state the accepted risk, and the T-4.3 test documents that behaviour.

## Consequences (if the recommendation is accepted)

- `users.token_version` is added in T-3.2 (DATA_MODEL §4.1).
- Logout ends every session of that user, which is acceptable for this platform.
