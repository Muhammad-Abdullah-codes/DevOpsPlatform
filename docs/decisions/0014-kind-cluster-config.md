# 0014: Local kind cluster name and configuration (PD-15)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

Pending decision PD-15 (`docs/ARCHITECTURE.md` §12) requires choosing the local `kind` cluster name and configuration for local Kubernetes development (P11–P13, P15–P16) and bootstrap rehearsals (T-17.9).

## Decision

1. **Cluster name:** `devops-platform` (`kubectl` context `kind-devops-platform`).
2. **Configuration file:** `kubernetes/kind-config.yaml` with a single `control-plane` node (lightweight on Docker Desktop while supporting workloads, Helm, Argo CD, and kube-prometheus-stack).
3. **Service access:** use `kubectl port-forward` for local access (matching `docs/ARCHITECTURE.md` §5: Grafana `:3001`, Argo CD `:8080`, apps `:3000`/`:8001`), so no host port mappings are required in `kind-config.yaml`.

## Consequences

- `kind create cluster --config kubernetes/kind-config.yaml` reproducibly creates the local cluster.
- No extra host ports are bound when the cluster is idle.

## Alternatives rejected

- Multi-node kind cluster with NodePort host mappings. Rejected because a single-node cluster uses less RAM on Windows Docker Desktop and `docs/ARCHITECTURE.md` §5 already standardizes on `kubectl port-forward`.
