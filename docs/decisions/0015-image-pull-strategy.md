# 0015: Container image pull strategy for kind and EKS (PD-6)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

Pending decision PD-6 (`docs/ARCHITECTURE.md` §12) requires defining how Kubernetes pulls application images on both local `kind` and Amazon EKS.

## Decision

1. **Local P11–P12 testing (`:local` images):** load locally built images (`customer-management:local`, `inventory-management:local`) directly into the `kind` cluster using `kind load docker-image <image> --name devops-platform` with `imagePullPolicy: IfNotPresent`.
2. **GHCR images (`ghcr.io/OWNER/<app>:<COMMIT_SHA>`, P13+ and EKS):**
   - Support `imagePullSecrets` in the `helm/application` chart (`imagePullSecrets: []` by default) so private GHCR packages work seamlessly with a `ghcr-pull-secret` created out-of-band per namespace (never committed to Git).
   - If the user sets GHCR packages to public visibility for the FYP demo, `imagePullSecrets` remains empty and no cluster pull secret is required.

## Consequences

- Local kind testing works offline without pushing to GHCR.
- The reusable Helm chart supports both public and private GHCR packages without manifest changes.

## Alternatives rejected

- Running a local Docker registry container alongside kind. Rejected because `kind load docker-image` is built into `kind` and adds no extra containers.
