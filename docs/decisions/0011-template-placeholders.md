# 0011: Template placeholder syntax and tokens (PD-4)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

Pending decision PD-4 (`docs/ARCHITECTURE.md` §12) requires defining the placeholder syntax and token list used in `templates/node-template` and `templates/python-template` and replaced by `backend/src/services/projectGenerator.ts` (T-6.4).

The syntax must not collide with GitHub Actions expressions (`${{ ... }}`), JavaScript template literals (`${...}`), or JSON/YAML string values, and templates must remain testable in place before replacement.

## Decision

1. **Syntax:** double curly braces with uppercase snake-case tokens: `{{TOKEN}}`.
2. **Standard tokens:**
   - `{{PROJECT_NAME}}` — project and repository slug (e.g. `customer-management`)
   - `{{PROJECT_DESCRIPTION}}` — human-readable project description
   - `{{TEAM_NAME}}` — owning team name (e.g. `Alpha Development Team`)
   - `{{ENVIRONMENT}}` — initial target environment (e.g. `staging`)
3. **Replacement scope:** `projectGenerator.ts` replaces all tokens across text files in the copied template directory and verifies that no `{{...}}` placeholder tokens remain (ignoring GitHub Actions `${{ ... }}` expressions).

## Consequences

- Both templates remain valid and pass their test suites before generation.
- `docs/CONVENTIONS.md` §4 documents the canonical token list.

## Alternatives rejected

- `${VAR}` or `$VAR`. Rejected because it collides with shell scripts, Dockerfiles, and JS template literals.
- `__TOKEN__`. Rejected because double underscores are common in Python (`__init__.py`, `__name__`).
