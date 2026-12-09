# Monitoring & Logging Guide

Observability runs in the `monitoring` namespace using `kube-prometheus-stack` (Prometheus, Grafana, Alertmanager), **Loki**, and **Grafana Alloy**.

## Accessing Grafana

Port-forward Grafana to local port `3001` (port `3000` is reserved for the Node.js application):

```powershell
kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3001:80
```

Open `http://localhost:3001`.

## Dashboards

Pre-configured dashboards live in `monitoring/grafana/`:

- Kubernetes Cluster
- Application
- Team Alpha
- Team Beta
- Platform

## Alert rules

Prometheus alert rules live in `monitoring/prometheus/` and cover:

- Application unavailable
- High CPU usage
- High memory usage
- Pod restarts
- Deployment failure
- High error rate

## Centralized logging (Loki & Alloy)

Applications write structured logs to `stdout`. Grafana Alloy collects container logs and ships them to Loki. Use Grafana **Explore** (Loki data source) to filter logs by namespace (`alpha-staging`, `beta-staging`, `alpha-production`, `beta-production`), application name, or severity (`error`, `warn`).
