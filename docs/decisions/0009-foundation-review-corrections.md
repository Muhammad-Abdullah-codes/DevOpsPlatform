# 0009: Corrections from the external foundation review

- **Status:** Accepted (user approval, 2026-12-02)
- **Date:** 2026-12-02

## Context

An external technical review of the foundation documents (before any development) requested corrections. The role-model change is recorded separately in ADR 0007, and logout in ADR 0008 (Proposed). This ADR records the rest.

## Decision

1. **Node template layout.**
   - `src/app.js` exports the Express app without listening.
   - `src/server.js` imports it and listens on port 3000.
   - `tests/health.test.js` uses Supertest on the imported app, with no second listening server.
   - The Python FastAPI template stays on port 8001.
2. **`project_jobs` stores the full creation request:** name, description, team, template, environment, visibility and requester. It also records the status, the failed step and error, the repo URL once known, and start/finish times. `project_id` stays nullable until completion.
   - The state machine is explicit: forward-only transitions, with `Completed` and `Failed` terminal.
   - Failed jobs stay in history and never create a `projects` row (DATA_MODEL §6).
3. **`audit_logs` is append-only** with `created_at` only. Existing events cannot be modified or deleted (DATA_MODEL §5).
4. **`security_scans` identifies the exact image and report:** commit SHA, image reference and digest, scan time, scanner version, scan status, severity counts, `policy_result` (passed or blocked), workflow run URL and report reference.
   - Full reports stay outside ordinary text columns.
   - Ingestion remains PD-9, with a pull-based, token-scoped design intended (ARCHITECTURE §12).
5. **Least-privilege GitHub App (T-7.1).** Request only documented, necessary permissions:
   - the repository-creation permission if GitHub offers one, otherwise Administration: write with a recorded reason;
   - Contents: write;
   - Workflows: write (required for `.github/workflows/` files);
   - Actions: read;
   - Metadata.
   The final set is verified with the `X-Accepted-GitHub-Permissions` header.
6. **Team-specific observability (PD-12, ARCHITECTURE §15).** Dashboard and folder visibility is not data isolation. The proposed design is Grafana organisations per team plus Loki multi-tenancy (one tenant per team via Alloy). The metrics approach is chosen in T-16.9.
7. **Cluster bootstrap (ARCHITECTURE §14).** The final EKS environment is rebuilt by one documented procedure (`docs/cluster-bootstrap.md`, T-17.9) that reuses the configuration tested on kind. It is rehearsed on a fresh kind cluster first. The final AWS phase is split into T-17.9 to T-17.14.
8. **Platform hosting for the final demo (PD-14)** is decided by an ADR in T-16.10 (local vs. `devops-system`) and applied on kind in T-16.11.
9. **Claude Code settings.**
   - Exact and wildcard ask rules for the bare and argument forms of `terraform apply`/`destroy`, `git push`/`commit` and `aws`, in Bash and PowerShell.
   - Deny rules for all real `.env` variants, private keys, Terraform state, plans and tfvars, and kubeconfig, while `.env.example` stays readable.
   - The VS Code starting-mode caveat is documented in `README.md`.

## Consequences

- The plan grows from 107 to 113 tasks: T-16.10 and T-16.11 are added, and P17 is restructured to T-17.1 to T-17.14.
- Task references in ADR 0006 move: re-provisioning is now T-17.10, verification T-17.11, the demo T-17.12 and destroy T-17.13.
