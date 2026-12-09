# Security Guide

Security controls are built into authentication, authorization, container scanning, and Kubernetes access.

## Authentication & RBAC

- **No public registration:** the initial Administrator account is created via a secure seed procedure; Admins create all other user accounts.
- **JWT + database verification:** every protected backend route validates the JWT and loads the active user and current team membership/role from PostgreSQL.
- **Team isolation:** Alpha developers and Team Leads cannot access or modify Beta resources, and vice versa.
- **Append-only audit logs:** security-relevant events (login, failed login, logout, user/team/project changes) are recorded in `audit_logs`.
- **Kubernetes RBAC:** each team receives scoped ServiceAccounts, Roles, and RoleBindings per namespace — never `cluster-admin`.

## Container vulnerability scanning (Trivy)

Every release image is scanned with Trivy in `release.yml` **before** publishing to GHCR:

| Severity | Policy action |
| --- | --- |
| `CRITICAL` | Block publishing (pipeline fails) |
| `HIGH` | Block publishing (pipeline fails) |
| `MEDIUM` | Report |
| `LOW` | Report |

Scan summaries (commit SHA, image reference, severity counts, policy result, and report reference) are stored in PostgreSQL and displayed on the **Security** page of the Developer Portal.

## Secrets management

Secrets never appear in Git. Local configuration lives in gitignored `.env` files, GitHub App keys live in gitignored `*.pem` files, and Kubernetes workloads reference Secrets rather than inline values.
