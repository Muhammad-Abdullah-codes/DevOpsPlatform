# 0002: Baseline technology stack, test frameworks and local database

- **Status:** Accepted (user approval, 2026-12-02)
- **Date:** 2026-12-02

## Context

Guide Part A §2 fixes the main technologies. The guide does not name test frameworks (apart from pytest), and it does not say how PostgreSQL runs locally.

## Decision

1. **Stack as in the guide:**
   - React + TypeScript (Vite), React Router, Axios, Lucide.
   - Node.js + Express + TypeScript backend with `pg`, `bcrypt`, `jsonwebtoken`, `zod`, `helmet`, `express-rate-limit`, `cors`, `dotenv`, `axios`, `simple-git`; dev tools `nodemon`, `typescript`, `tsx`.
   - PostgreSQL.
   - Templates: Node.js/Express and Python/FastAPI.
   - Docker, GitHub Actions, Trivy, GHCR.
   - Helm, Kubernetes (kind locally, EKS on AWS), Argo CD, Terraform.
   - kube-prometheus-stack (Prometheus, Grafana, Alertmanager), Loki, Grafana Alloy.
   - MkDocs Material.
2. **Test frameworks:**
   - Vitest for JavaScript/TypeScript unit tests (frontend, backend, Node template).
   - Supertest for Express API integration tests.
   - React Testing Library for frontend components where appropriate.
   - pytest for the Python/FastAPI template.
3. **Local PostgreSQL** runs through Docker Compose (root `docker-compose.yml`) with persistent storage in a named Docker volume. A native Windows PostgreSQL install is not required.
4. **Versions** are pinned when each tool is first installed, and recorded in `docs/ARCHITECTURE.md` §2.

## Consequences

- The backend needs a `src/app.ts` (the exported app) and `src/server.ts` (the listener) split so that Supertest can test it.
- Docker Desktop must be running for database work from P3 onwards.
- Any library not listed here or in the guide needs a new ADR.

## Alternatives rejected

- Jest. Rejected because the user chose Vitest.
- Native Windows PostgreSQL. Rejected because Docker Compose is reproducible and matches the guide's `docker-compose.yml`.
