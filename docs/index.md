# DevOps Platform Documentation

Welcome to the **DevOps Platform** Internal Developer Platform (IDP) documentation portal.

Developers in **Alpha Development Team** and **Beta Development Team** use the Developer Portal to create standardized applications from templates, trigger automated CI/CD pipelines, scan container images with Trivy, deploy via GitOps (Argo CD) to Kubernetes, and observe metrics and logs through Prometheus, Grafana, and Loki.

## Quick links

- [Installation](installation.md) — local prerequisites and setup on Windows (PowerShell)
- [Architecture](ARCHITECTURE.md) — system overview, ports, namespaces, and CI/CD flow
- [Developer Guide](developer-guide.md) — day-to-day workflow for team developers
- [Project Creation & Templates](project-creation.md) — Node.js (Express) and Python (FastAPI) templates
- [CI/CD Guide](ci-cd-guide.md) — Pull Request checks and `main` release pipelines
- [Security Guide](security-guide.md) — Trivy vulnerability scanning policy and RBAC
- [Monitoring & Logging](monitoring-guide.md) — Prometheus, Grafana, and Loki

## Service ports

| Service | Port | URL |
| --- | --- | --- |
| Developer Portal (React/Vite) | `5173` | `http://localhost:5173` |
| Platform Backend (Express/TS) | `5000` | `http://localhost:5000/api` |
| Node.js Application (`customer-management`) | `3000` | `http://localhost:3000/health` |
| Python Application (`inventory-management`) | `8001` | `http://localhost:8001/health` |
| PostgreSQL (Docker Compose) | `5432` | `localhost:5432` |
| Grafana (port-forward `3001:80`) | `3001` | `http://localhost:3001` |
| Argo CD (port-forward `8080:443`) | `8080` | `https://localhost:8080` |
| Documentation Portal (MkDocs) | `8000` | `http://127.0.0.1:8000` |
