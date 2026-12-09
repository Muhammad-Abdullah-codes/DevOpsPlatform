# Kubernetes Guide

The platform runs locally on **kind** (Kubernetes in Docker) and deploys to **Amazon EKS** on AWS using the exact same manifests, Helm chart, and Argo CD applications.

## Namespaces

| Namespace | Purpose |
| --- | --- |
| `devops-system` | Platform components (if deployed in-cluster) |
| `argocd` | Argo CD GitOps controller |
| `monitoring` | `kube-prometheus-stack` (Prometheus, Grafana, Alertmanager), Loki, Grafana Alloy |
| `alpha-staging` | `customer-management` staging |
| `beta-staging` | `inventory-management` staging |
| `alpha-production` | `customer-management` production |
| `beta-production` | `inventory-management` production |

## Reusable Helm chart (`helm/application`)

A single Helm chart deploys both applications. Application-specific ports (`3000` for Node.js, `8001` for Python), commit-SHA image tags, replica counts, resource requests/limits, and `/health` readiness/liveness probes are supplied through values files (`values-staging.yaml`, `values-production.yaml`, and per-app values in `devops-deployments`).

Validate the chart locally:

```powershell
helm lint ./helm/application
```

## GitOps with Argo CD

Argo CD Applications (`argocd/applications/`) sync `devops-deployments` automatically with prune and self-heal enabled:

- `customer-management-staging` → `alpha-staging`
- `customer-management-production` → `alpha-production`
- `inventory-management-staging` → `beta-staging`
- `inventory-management-production` → `beta-production`

Access Argo CD locally:

```powershell
kubectl port-forward svc/argocd-server -n argocd 8080:443
```
