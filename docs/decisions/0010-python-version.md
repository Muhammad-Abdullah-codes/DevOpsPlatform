# 0010: Python version for templates and documentation (PD-17)

- **Status:** Proposed — chosen during autonomous run, needs review
- **Date:** 2026-12-09

## Context

Pending decision PD-17 (`docs/ARCHITECTURE.md` §12) requires pinning the Python version used by `templates/python-template` (including its CI workflow and future Dockerfile) and `docs-venv` for MkDocs.

The local Windows development environment has Python `3.12.10` installed.

## Decision

Pin **Python 3.12** (`3.12.10` locally, `python:3.12-slim` for container builds, `python-version: "3.12"` in GitHub Actions) for both `templates/python-template` and `docs-venv`.

## Consequences

- `templates/python-template` and `docs-venv` run on the same installed Python 3.12 runtime without requiring additional system installations.
- `templates/python-template/.github/workflows/ci.yml` and `Dockerfile` (P8) target Python `3.12`.

## Alternatives rejected

- Python 3.11 or 3.13. Rejected because Python 3.12.10 is already installed on the host and is a current supported stable release.
