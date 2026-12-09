# 0012: Database schema change approach (PD-16)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

Pending decision PD-16 (`docs/ARCHITECTURE.md` §12, `docs/DATA_MODEL.md` §9) asks how schema changes are applied after `database/schema.sql` is first loaded into PostgreSQL.

## Decision

1. `database/schema.sql` remains the canonical, single-file schema for bootstrapping an empty `devops_platform` database.
2. During local development before production data exists, schema changes update both `database/schema.sql` and `docs/DATA_MODEL.md` in the same commit, and developers may either apply a numbered SQL file from `database/migrations/NNNN_*.sql` (created only when needed) or recreate the local Docker volume (`docker compose down -v && docker compose up -d`) and re-apply `database/schema.sql`.
3. No external ORM or migration framework is added (respecting ADR 0002).

## Consequences

- `database/schema.sql` always stays in sync with `docs/DATA_MODEL.md` and can initialize a fresh database in one command.
- Zero extra runtime dependencies are introduced.

## Alternatives rejected

- Adding Prisma, Knex, or TypeORM. Rejected because ADR 0002 specifies raw `pg` with parameterised SQL and forbids unlisted libraries without an ADR.
