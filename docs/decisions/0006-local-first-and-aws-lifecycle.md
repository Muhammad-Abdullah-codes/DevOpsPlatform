# 0006: Local-first development and the AWS lifecycle

- **Status:** Accepted (user approval, 2026-12-02). The decision is unchanged. Task references were renumbered by ADR 0009: re-provision is now T-17.10, verification T-17.11, the demo T-17.12 and destroy T-17.13, with the bootstrap procedure in T-17.9.
- **Date:** 2026-12-02

## Context

Guide Part H §2 warns that EKS, worker nodes, NAT gateways, load balancers and storage cost money even when idle. Part H places AWS (P14) before monitoring (P15) and RBAC/environments (P16).

## Decision

1. **Local development:** kind (local Kubernetes), Docker Desktop, and PostgreSQL in Docker Compose.
2. **At P14,** provision EKS with Terraform, verify it (T-14.9), then destroy it when it is safe to (T-14.10).
3. **P15 and P16** run on kind.
4. **For the final demonstration,** re-provision AWS (T-17.9), run the demo, then destroy it again.
5. `terraform apply`, `terraform destroy` and any consequential AWS operation (anything that creates, changes or deletes resources) run **only after the user's explicit approval for that specific run**. Claude Code's `.claude/settings.json` sets these commands to "ask".
6. After any AWS work, Claude reminds the user to destroy the resources and to check for leftover billable resources.

## Consequences

- The Terraform code must be able to create and destroy the whole environment repeatedly.
- The Terraform state backend is decided in T-14.3 (PD-10) so that destroy stays reliable.

## Alternatives rejected

- Keeping EKS running from P14 to the end. Rejected because of the cost.
- Skipping AWS entirely. Rejected because cloud deployment is an FYP deliverable (original tasks 8, 10 and 11).
