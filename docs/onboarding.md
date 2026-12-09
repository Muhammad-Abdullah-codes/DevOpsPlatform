# Developer Onboarding Guide

Welcome to the DevOps Platform. Follow these 13 steps to go from a new account to running, deploying, monitoring, and troubleshooting your first service.

## 1. How to receive a platform account

There is no public self-registration on the DevOps Platform. Ask your platform Administrator to create an account for you (`platform_role = User`) via **Administration → Users** in the portal. Your Administrator will provide your login email and initial password through a secure channel.

## 2. How to log in

1. Open the Developer Portal at `http://localhost:5173`.
2. Enter your email and password on the **Login** page.
3. Upon successful authentication, you are redirected to the **Dashboard**.

## 3. How to join a team

Team memberships (`Alpha Development Team` or `Beta Development Team`) are managed by a platform Administrator or by the **Team Lead** of your team:

- Ask your Team Lead (or Admin) to add you under **Teams → Team Members** with the `Developer` role.
- Once added, your team and its projects appear automatically in the portal.

## 4. How to create a project

1. In the sidebar, open **Projects → Create Project**.
2. Enter a project name (3–63 characters, lowercase letters, digits, and single hyphens, e.g. `customer-management`), a description, your team, repository visibility, and target environment (`staging`).
3. Submit the form and watch the creation job progress: `Pending` → `Generating` → `Creating repository` → `Pushing files` → `Completed`.

## 5. How to select a template

On the **Create Project** page, choose one of the two standardized templates:

- **Node.js REST API (`node-template`):** Express application listening on port `3000`, tested with Vitest + Supertest.
- **Python REST API (`python-template`):** FastAPI + Uvicorn application listening on port `8001`, tested with `pytest`.

## 6. How to access GitHub

1. Open **Projects** and click your project to open **Project Details**.
2. Copy the GitHub repository URL shown on the details page.
3. Clone the repository locally using Git:

```powershell
git clone <repository-url>
cd <project-name>
```

## 7. How to run an application locally

**Node.js application (port `3000`):**

```powershell
npm install
npm test
npm start
Invoke-RestMethod http://localhost:3000/health
```

**Python application (port `8001`):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest
uvicorn app.main:app --host 0.0.0.0 --port 8001
Invoke-RestMethod http://localhost:8001/health
```

## 8. How to push code

Direct pushes to `main` are blocked by branch protection. Always work on a feature branch and open a Pull Request:

```powershell
git checkout -b feat/my-change
git add .
git commit -m "feat: add new endpoint"
git push -u origin feat/my-change
```

Open a Pull Request targeting `main` on GitHub.

## 9. How to view CI results

- On GitHub, check the **Actions** tab (or the PR checks section) for the `ci.yml` workflow (tests + Docker build check).
- After merging to `main`, `release.yml` runs tests, builds the commit-SHA image, scans it with Trivy, publishes to GHCR, and updates `devops-deployments`.
- In the Developer Portal, open **Projects → Project Details** to see the latest commit and CI status, and open **Security** to view Trivy scan results.

## 10. How to view deployment status

- In the Developer Portal, open **Deployments** and select a deployment to inspect **Deployment Details** (application, team, commit SHA, environment, status, deployment time, and Argo CD sync status).
- To inspect Argo CD directly (when connected to the cluster):

```powershell
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

Open `https://localhost:8080` and verify your application shows `Synced` and `Healthy`.

## 11. How to access monitoring

1. In the Developer Portal, open **Monitoring** for links to your team's Grafana dashboards.
2. When accessing Grafana locally via port-forward (port `3001`):

```powershell
kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3001:80
```

3. Open `http://localhost:3001` and log in to your team's Grafana organisation to view Cluster, Application, and Team dashboards.

## 12. How to view application logs

1. Open Grafana (`http://localhost:3001`) and navigate to **Explore**.
2. Select the **Loki** data source.
3. Filter by your team's namespace (e.g. `{namespace="alpha-staging"}` or `{namespace="beta-staging"}`) and application label, or search for `error` / `warn` messages.

## 13. How to report a problem

1. Check the [Troubleshooting Guide](troubleshooting.md) and [FAQ](faq.md) first.
2. Gather the relevant context:
   - Project name, team, and environment (`staging` or `production`)
   - Commit SHA and GitHub Actions run URL (for CI or Trivy failures)
   - Argo CD sync status or pod logs from Loki (for deployment or runtime issues)
3. Escalate to your **Team Lead** for team-scoped issues or to the **Platform Administrator** for account, RBAC, cluster, or observability issues.
