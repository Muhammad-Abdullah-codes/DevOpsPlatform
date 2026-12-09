# Developer Guide

This guide explains the standard developer workflow on the DevOps Platform.

## Roles and access

The platform uses a two-level role model:

- **Platform role (`Admin` or `User`):** Admins manage users, teams, and global platform settings. Standard users have `User`.
- **Team role (`Team Lead` or `Developer`):** Scoped to a specific team (`Alpha Development Team` or `Beta Development Team`). Team Leads can add and remove Developers in their own team.

All permissions are enforced by the backend from the database on every request.

## Daily workflow

1. **Log in** to the Developer Portal (`http://localhost:5173`) with your platform account.
2. **Select your team** and view existing projects or create a new project from a template.
3. **Clone the generated GitHub repository** and create a feature branch.
4. **Run tests locally** before pushing:
   - Node.js apps: `npm test` (Vitest + Supertest)
   - Python apps: `pytest`
5. **Open a Pull Request** targeting `main`. The `ci.yml` workflow runs tests and verifies the Docker build.
6. **Merge to `main`** once checks pass. The `release.yml` workflow runs tests, builds a commit-SHA-tagged image, scans it with Trivy, publishes to GHCR, and updates `devops-deployments` for staging.
7. **Monitor your deployment** via the portal, Argo CD, Grafana, and Loki.
