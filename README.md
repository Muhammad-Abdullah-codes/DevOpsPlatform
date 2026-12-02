# DevOps Platform for Multi-Team Software Development

This is a Final Year Project: an **Internal Developer Platform**. Developers from two teams (Alpha and Beta) log in to a web portal and create a project from a standard template. The platform then automatically:

1. creates the GitHub repository with generated application code;
2. tests it with GitHub Actions;
3. builds the Docker image and scans it with Trivy;
4. publishes it to GitHub Container Registry, tagged with its commit SHA;
5. deploys it with Argo CD and Helm to Kubernetes (kind locally, Amazon EKS in the cloud);
6. monitors it with Prometheus and Grafana, and collects its logs with Loki.

Access is controlled by a platform role (Admin or User) and by per-team roles (Team Lead or Developer).

## Status

The foundation (specs, plan and tooling configuration) is in place, and implementation has not started. See [docs/PROGRESS.md](docs/PROGRESS.md).

## Documentation

| Document | Contents |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | Problem, users, requirements, scope, traceability of the 25 FYP tasks |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, stack, folder layout, ports, names, namespaces, CI/CD flow |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | PostgreSQL tables and relationships |
| [docs/API.md](docs/API.md) | REST API and access rules |
| [docs/CONVENTIONS.md](docs/CONVENTIONS.md) | Coding and infrastructure conventions |
| [docs/TESTING.md](docs/TESTING.md) | Test strategy, failure experiments, Definition of Done |
| [docs/TASKS.md](docs/TASKS.md) | Implementation plan (P1 to P17) |
| [docs/decisions/](docs/decisions/) | Architecture decision records |
| [DevOps-Platform-Implementation-Guide.md](DevOps-Platform-Implementation-Guide.md) | Original implementation guide |

## Repository layout

```
frontend/      React + TypeScript developer portal (Vite, :5173)
backend/       Node.js + Express + TypeScript API (:5000)
database/      PostgreSQL schema
templates/     node-template (Express, :3000), python-template (FastAPI, :8001)
helm/          Reusable application chart
kubernetes/    Namespaces, RBAC, raw manifests
argocd/        Argo CD Applications
terraform/     AWS modules (network, security, eks) and environments
monitoring/    Prometheus rules, Grafana dashboards, Loki/Alloy config
security/      Trivy policy
docs/          Project documentation (and, later, the MkDocs portal)
```

## Getting started

Requirements: Windows, PowerShell, VS Code, Node.js, Git and Docker Desktop. The rest of the setup steps are added to this README as each part is implemented.

1. Copy `.env.example`: the Docker Compose section goes into `.env`, and the backend section into `backend/.env`. Fill in the values. Never commit either file.

## Claude Code configuration

`.claude/settings.json` is committed and enforced by Claude Code:
- **Plan mode** is the default starting mode (`permissions.defaultMode: "plan"`).
- **Ask before running:** `git commit` and `git push`, `terraform apply`/`destroy`/`import`/`state`, any `aws` command, `kubectl delete`, `kind delete`, and removing Docker volumes. Each rule covers both the bare command and the form with arguments, in Bash and PowerShell.
- **Never readable:** real environment files, private keys, Terraform state, plans and tfvars, kubeconfig, and the `~/.aws` and `~/.ssh` folders.

Notes:
- `.env.example` stays readable. There is deliberately no `.env.*` wildcard deny rule, because it would also block the example file. Each real variant is listed instead (`.env`, `.env.local`, `.env.*.local`, `.env.development`, `.env.test`, `.env.staging`, `.env.production`). If you add another variant, add a deny rule for it.
- **VS Code extension:** the extension may not use the project's `defaultMode` as its starting mode. Set the starting permission mode in the extension's own user settings, or switch to plan mode at the start of each session (Shift+Tab, or `/plan`). Deny and ask rules apply in every mode.
- Personal overrides go in `.claude/settings.local.json` (gitignored). Never use it to loosen the deny rules.
