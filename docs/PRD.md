# PRD: DevOps Platform for Multi-Team Software Development

Source: `DevOps-Platform-Implementation-Guide.md` (the guide), Parts A, B, Phase 1, Part G and Part H, plus the decisions in `docs/decisions/`. If this file and the guide disagree, the ADRs in `docs/decisions/` win, then this file, then the guide.

## 1. Problem and motivation

Organisations with several development teams set up repositories, Docker, CI/CD, Kubernetes, monitoring and security separately for every project. The result is inconsistent and slow (guide Step 1.1):

| No. | Existing problem | Our solution |
| --- | --- | --- |
| 1 | Manual project creation | Automated project generator |
| 2 | Different project structures | Standardized templates |
| 3 | Manual Docker configuration | Docker templates |
| 4 | Inconsistent testing | Standard CI pipelines |
| 5 | Manual deployment | Automated CD |
| 6 | Manual infrastructure setup | Terraform |
| 7 | Complex Kubernetes configuration | Kubernetes and Helm templates |
| 8 | No centralized monitoring | Grafana |
| 9 | Scattered application logs | Loki |
| 10 | No standard security checks | Trivy |
| 11 | No team-level permissions | RBAC |
| 12 | Difficult developer onboarding | Documentation portal |

We build an **Internal Developer Platform (IDP)**: one portal through which a developer creates a project from a template. The platform then creates the GitHub repository, and the standard pipeline tests, builds, scans, publishes, deploys (GitOps), monitors and logs the application.

## 2. Users and roles (guide Steps 1.2, 20.1)

Roles exist at two levels (ADR 0007).

**Platform role** (`users.platform_role`):

| Role | Permissions |
| --- | --- |
| Admin | Global platform management: all users, teams, memberships, projects and platform settings. Creates user accounts, sets platform roles, and assigns any team role. |
| User | No global permissions. All access comes from team memberships. |

**Team role** (`team_members.membership_role`, valid only within that team):

| Role | Permissions within their team |
| --- | --- |
| Team Lead | Manages the team's projects and deployments. Adds and removes the team's **Developers**. Cannot assign the Team Lead role or Admin, and cannot change or remove their own membership. |
| Developer | Views the team's projects, creates projects for the team, views the team's deployments. |

A user can be Team Lead in one team and Developer in another, and each role applies only to its own team. Team permissions are checked against the **current** membership in the database, not against the JWT alone.

There is **no public self-registration** (ADR 0004). The first Admin is created by a secure seed/setup procedure, and the Admin creates every other account.

## 3. Demonstration teams (guide Steps 1.3, 22.1-22.4)

| Team | Name | Project | Application name | Template | Staging / production namespaces |
| --- | --- | --- | --- | --- | --- |
| Alpha | Alpha Development Team | Customer Management System | `customer-management` | Node.js REST API (Express) | `alpha-staging` / `alpha-production` |
| Beta | Beta Development Team | Inventory Management System | `inventory-management` | Python REST API (FastAPI) | `beta-staging` / `beta-production` |

Each team has 1 Team Lead and 2 Developers (team roles), so there are 4 developers in total. All six are platform `User`s; only the Administrator has platform role `Admin`.

## 4. Objectives and success criteria

The platform is complete when the 12-step live demonstration in guide Part G §2 runs end to end:

1. The Admin logs in and creates the Alpha and Beta teams.
2. Alpha creates Customer Management from the Node.js template.
3. Beta creates Inventory Management from the Python template.
4. Both GitHub repositories are generated.
5. CI pipelines pass.
6. Images are published to GHCR.
7. Trivy reports are shown.
8. Argo CD deploys both applications.
9. Prometheus and Grafana show metrics.
10. Loki shows logs.
11. Team isolation is demonstrated.
12. Failure recovery is demonstrated.

Further success criteria:
- All 12 failure experiments (TC-01 to TC-12) are recorded in `docs/testing-report.md` (Stage 23).
- Every item of the final deliverables checklist (Part G §3) has evidence.

## 5. Functional requirements

Priority uses MoSCoW: M = Must, S = Should. FR-1 to FR-13 come from guide Step 1.4. FR-14 to FR-21 come from later stages and the approved decisions.

| ID | Requirement | Priority | Guide source |
| --- | --- | --- | --- |
| FR-1 | Users can log in and log out (JWT). The logout behaviour is defined by PD-2 / ADR 0008. | M | 1.4, 20.2 |
| FR-2 | An Admin can create teams. | M | 1.4, 22.1 |
| FR-3 | An authorised user can create a project for their team through one form. | M | 1.4, 14.1-14.3 |
| FR-4 | The user selects an application template (Node.js REST API / Python REST API). | M | 1.4, 5.3 |
| FR-5 | The platform creates a GitHub repository and pushes the generated files. | M | 1.4, Stage 13 |
| FR-6 | Docker images are built automatically for each application. | M | 1.4, Phase 6, Stage 15 |
| FR-7 | Automated tests run in CI on pull requests and before release. | M | 1.4, Phase 7 |
| FR-8 | Images are scanned with Trivy; CRITICAL/HIGH findings block publishing. | M | 1.4, Stage 16 |
| FR-9 | Applications are deployed to Kubernetes through Helm and Argo CD (GitOps). | M | 1.4, Stage 17 |
| FR-10 | The portal shows deployment status and deployment details. | M | 1.4, 17.5 |
| FR-11 | Metrics, dashboards and alerts are available (Prometheus, Grafana). | M | 1.4, Stage 18 |
| FR-12 | Application logs are centralised and searchable (Loki, Alloy, Grafana). | M | 1.4, Stage 19 |
| FR-13 | Permissions are enforced by platform role and by team role in the owning team's context, in the backend and in Kubernetes. Team monitoring and log data are isolated per team (PD-12). | M | 1.4, Stage 20, ADR 0007 |
| FR-14 | An Admin can create, view and update users and set their platform role. There is no public registration. | M | 3.3 (Users), ADR 0004 |
| FR-15 | An Admin can add members with any team role and change team roles. A Team Lead can add and remove Developers in their own team only. | M | Part H P5, 22.5, ADR 0007 |
| FR-16 | Project creation runs as a tracked job (Pending, Generating, Creating repository, Pushing files, Completed, Failed). The full request is stored, and failed jobs stay in history but are never shown as projects. | M | 14.2 |
| FR-17 | The portal shows project details: repository, default branch, latest commit and CI status. | M | 13.4 |
| FR-18 | Trivy scan results are stored and shown on a Security page. | M | 16.5 |
| FR-19 | Separate staging and production environments exist. Production releases require approval. | M | Stage 21 |
| FR-20 | Security-relevant user actions are recorded in audit logs. | M | 2.2, 2.3 |
| FR-21 | A documentation portal (MkDocs Material) and an onboarding guide exist. | M | Stages 24, 25 |
| FR-22 | The dashboard shows totals, deployment success/failure, recent activity and team-wise status. | S | 3.4, 22.6 |

## 6. Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Security: bcrypt password hashing, JWT authentication, RBAC with ownership checks, input validation (zod), secrets only in environment variables, GitHub App installation tokens rather than personal access tokens, audit logging (Step 2.3). |
| NFR-2 | A missing, invalid or revoked token gives HTTP 401. A forbidden platform role, a missing team membership or an insufficient team role gives HTTP 403 (Stage 23 TC-06, TC-08). |
| NFR-9 | Least privilege for integrations: the GitHub App requests only the permissions it needs, each with a documented reason (T-7.1). Kubernetes and Grafana access is team-scoped. |
| NFR-3 | Supply chain: images are tagged with an immutable commit SHA. Deployments never use `latest`. Unscanned or failed images are never deployed. |
| NFR-4 | GitOps: CI never applies to Kubernetes. Argo CD syncs from the `devops-deployments` repository. |
| NFR-5 | Reliability: readiness and liveness probes, self-healing, rollback by Git revert (Stage 23). |
| NFR-6 | Cost: develop locally (kind, Docker Desktop, PostgreSQL in Docker Compose). Use AWS only at P14 and for the final demo, then destroy it (Part H §2). |
| NFR-7 | Environment: Windows, PowerShell, VS Code. All instructions are given as PowerShell commands. |
| NFR-8 | Reproducibility: infrastructure is defined as code (Terraform, Helm, Argo CD manifests); tool and chart versions are pinned. |

## 7. Out of scope

- Public user self-registration.
- Templates other than the Node.js (Express) and Python (FastAPI) templates.
- Cloud providers other than AWS. Kubernetes distributions other than kind (local) and EKS (cloud).
- Any technology not listed in `docs/ARCHITECTURE.md` §2 (for example other CI systems, other registries, service meshes, SSO/OAuth login, other UI frameworks) unless an ADR approves it.
- Approved exceptions to the Trivy policy (the guide mentions this as a later possibility; it is not planned).
- Leaving AWS infrastructure running beyond verification and the final demonstration.

## 8. Assumptions and constraints

- One developer (the student) on Windows with Docker Desktop. Project root: `D:\DevOpsPlatform`.
- A personal GitHub account or organisation hosts the platform repo (`devops-platform`), the generated application repos and the `devops-deployments` repo.
- An AWS account is available for P14 and the final demonstration, under a small budget.
- Every stage must produce a working result before the next one starts (guide introduction).

## 9. Traceability: the 25 original FYP tasks

| # | Original task (guide Part B) | Implemented in (`docs/TASKS.md`) |
| --- | --- | --- |
| 1 | Requirements and problem analysis | This PRD (foundation); T-17.8 (final requirements specification) |
| 2 | Architecture and system design | `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md` (foundation); T-3.2 (schema design); T-17.8 (diagrams) |
| 3 | Developer portal | P1 (T-1.2 to T-1.6); UI tasks in P4, P5, P6, P7, P9, P10, P13, P15, P16; hosting decision T-16.10, T-16.11 |
| 4 | Project templates | P6 (T-6.1 to T-6.5) |
| 5 | Docker templates | P8 (T-8.1 to T-8.3) |
| 6 | CI templates | P9 (T-9.1 to T-9.5) |
| 7 | CD templates | T-10.2, T-10.3 (publish); T-13.5 (deployment repo update); T-16.5 (production approval) |
| 8 | Terraform modules | T-14.3 to T-14.7 |
| 9 | Kubernetes and Helm | P11, P12 |
| 10 | AWS infrastructure | T-14.1, T-14.2, T-14.8, T-14.10, T-17.10, T-17.13 |
| 11 | Kubernetes deployment (EKS) | T-14.9, T-17.9, T-17.10, T-17.11 |
| 12 | Argo CD installation | T-13.2 to T-13.4 |
| 13 | GitHub integration | T-7.1, T-7.2, T-7.6 |
| 14 | Automated project creation | T-7.3 to T-7.5, T-7.7 |
| 15 | Automated container builds | T-9.1 to T-9.3 (build), T-10.2, T-10.3 (publish) |
| 16 | Security scanning | P10 (T-10.1 to T-10.7) |
| 17 | Automated Kubernetes deployment | T-13.5 to T-13.7 |
| 18 | Monitoring | T-15.1 to T-15.5, T-15.8 |
| 19 | Centralized logging | T-15.6, T-15.7, T-16.9 |
| 20 | Role-based access | T-4.3, T-4.4, P5 (platform); T-16.1, T-16.2 (matrix tests, Kubernetes RBAC) |
| 21 | Staging and production | T-16.3 to T-16.5 |
| 22 | Two independent teams | T-16.6 to T-16.8, T-17.12 (live demo) |
| 23 | Failure testing | T-17.1, T-17.2 |
| 24 | Documentation | T-17.3, T-17.4, T-17.6 |
| 25 | Developer onboarding | T-17.5, T-17.7 |

## 10. Open questions

See `docs/ARCHITECTURE.md` §12 (pending decisions). Each one is attached to the task where it must be decided.
