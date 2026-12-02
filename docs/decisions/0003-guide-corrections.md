# 0003: Corrections to inconsistencies in the guide

- **Status:** Accepted (user approval, 2026-12-02)
- **Date:** 2026-12-02

## Context

The guide contradicts itself in several places. These were reported before any development started, and the user chose the resolutions below.

## Decision

1. **Task numbering.** Phases 1 to 3 match Stages 1 to 3. Phase 4 has no Stage. From then on, Phase N is Stage N−1. Part C then restarts at "Stage 13, Step 13.1", which clashes with "Phase 13, Step 13.1".
   - The plan uses only the Part H priorities P1 to P17, with task IDs `T-<P>.<n>`.
   - Guide sources are cited unambiguously as `PhX/StY x.y` (Phases 1 to 13) or `StY y.z` (Part C to F stages).
2. **Ports.** React 5173, backend 5000, Node app 3000, **Python app 8001** (the guide never gave one), PostgreSQL 5432, **Grafana 3001** on the local port-forward (`3001:80`; the guide used 3000, which clashed with the Node app), Argo CD 8080, MkDocs 8000.
3. **Helm chart tree.** Step 10.4 lists `templates/` twice. The chart has one `templates/` folder (`deployment.yaml`, `service.yaml`, `configmap.yaml`). `values-staging.yaml` and `values-production.yaml` sit at the chart root.
4. **Application names.** `customer-management` and `inventory-management` are used for repositories, images, Helm releases, Kubernetes Deployments and DB project names.
   - This replaces the guide's `customer-api` and `inventory-api` (Phase 6, Step 16.2, Step 10.5).
   - Local test images are tagged `:local`.
   - Argo CD Applications are named `<app>-staging` and `<app>-production`.
5. **Namespaces.** Only `devops-system`, `argocd`, `monitoring`, `alpha-staging`, `beta-staging`, `alpha-production` and `beta-production`.
   - The guide's `team-alpha`, `team-beta`, `staging` and `production` namespaces are not created.
   - Loki goes in `monitoring`.
6. **Dockerfiles and workflows** live only inside each template (the single source of truth for generated repos).
   - There is no top-level `docker/` or `github-actions/` folder (unlike guide Part A §3).
   - The platform itself may get its own Dockerfiles and workflows later (PD-14).
7. **Data model.** Two tables are added to the guide's nine: `project_jobs` (Step 14.2 job statuses) and `security_scans` (Step 16.5 scan results).
8. **Frontend pages.** Security, Project Details, Deployment Details and Team Members are added to the Step 3.3 page list.
9. **Documentation location.** All docs live in `docs/`, served later by a root `mkdocs.yml`. There is no separate `docs-portal/` tree (unlike guide Step 24.2).
   - The onboarding guide is `docs/onboarding.md` and the test report is `docs/testing-report.md`.
   - The portal's Architecture page reuses `docs/ARCHITECTURE.md`, because `architecture.md` would collide with it on Windows' case-insensitive file system.
10. **Project root** is `D:\DevOpsPlatform` (the guide's commands use `E:\DevOpsPlatform`).

## Consequences

- When a guide command uses an old name, port, path or namespace, translate it to the values above.

## Alternatives rejected

- Renumbering the guide itself. Rejected because the guide stays unmodified as the original reference.
- Moving the Node app off port 3000. Rejected because 3000 is used in the guide's Docker and Helm values.
