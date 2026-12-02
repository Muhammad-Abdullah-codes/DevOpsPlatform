# 0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-02

## Context

The project follows `DevOps-Platform-Implementation-Guide.md`, but the guide has inconsistencies and leaves some details open. Claude Code works across many sessions, and without a written record it may re-argue settled choices or drift from them.

## Decision

- Record every significant design decision as an ADR in `docs/decisions/NNNN-short-title.md`. Each ADR has a Status (Proposed, Accepted, Superseded by NNNN), Date, Context, Decision, Consequences and Alternatives rejected.
- An ADR becomes **Accepted** only after the user approves it. Claude may draft ADRs as **Proposed**.
- Accepted ADRs are not edited. To change a decision, write a new ADR that supersedes the old one.
- Precedence: Accepted ADRs, then `docs/PRD.md` and `docs/ARCHITECTURE.md`, then the original guide.

## Consequences

- Each changed decision also updates the affected docs (`ARCHITECTURE.md`, `API.md`, `DATA_MODEL.md`, `TASKS.md`, `CLAUDE.md`) in the same commit.
- The ADRs also supply material for the design-justification chapter of the FYP report.

## Alternatives rejected

- A single "decisions" section inside ARCHITECTURE.md. Rejected because it is easy to overwrite and gives no history.
