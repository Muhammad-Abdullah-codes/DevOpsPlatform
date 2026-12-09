# Testing strategy

Source: guide Steps 3.6 Testing, 4.6 Testing, 7.5, 13.5, 14.4, 15.4, 17.6, 20.5, 21.5, 22.5, Stage 23, plus ADR 0002 (test frameworks).

## 1. Frameworks (ADR 0002)

| Area | Framework | Command |
| --- | --- | --- |
| Frontend components (`frontend/`) | Vitest + React Testing Library | `cd frontend; npm test` |
| Backend units (`backend/`) | Vitest | `cd backend; npm test` |
| Backend HTTP and integration | Supertest (imports `app` from `src/app.ts`) | Same as backend |
| Node template | Vitest + Supertest (`tests/health.test.js` imports `src/app.js`; no listening server) | `cd templates/node-template; npm test` |
| Python template | pytest (`tests/test_health.py`) | `cd templates/python-template; .\.venv\Scripts\pytest.exe` |
| Manual API checks | VS Code REST Client or Postman (Step 4.6), or `Invoke-RestMethod` | — |

## 2. What must be tested

- **Every backend endpoint:** the full set of cases in `docs/API.md` §4:
  - a happy path, and 401 without a token;
  - 403 for the wrong platform role, for a non-member and for the wrong team role;
  - 403 when the role is held in another team;
  - 403 immediately after a membership is removed.
- **Authentication:**
  - wrong password gives 401 (TC-07); missing token gives 401 (TC-08); expired, malformed and deactivated-user tokens give 401;
  - **reuse of a token after logout** is tested in T-4.3: 401 with server-side revocation, or the behaviour ADR 0008 accepts.
- **Services:**
  - project generator: name validation, placeholder replacement, temporary directory cleanup;
  - project creation job: every state transition, `Failed` from each step, terminal states never changing, no `projects` row for a failed job (DATA_MODEL §6);
  - mock GitHub HTTP calls in unit tests.
- **Audit:** the application never updates or deletes `audit_logs` rows, and the DB-level protection from T-3.2 rejects an `UPDATE`.
- **Frontend:** navigation renders every sidebar link. Protected routes redirect when logged out. Forms validate their input.
- **Templates:** `/health` and `/api/info` return 200. The Node template tests import `app.js` directly.
- **Observability isolation (T-16.9):** an Alpha identity cannot query Beta logs or metrics through dashboards, Explore or a direct data-source query.
- **Cluster bootstrap (T-17.9, T-17.11):** a fresh cluster rebuilt with `docs/cluster-bootstrap.md` passes the full component checklist.
- **Infrastructure checks** (no unit tests, but each must be shown):
  - `helm lint`
  - `helm template`
  - `terraform validate`
  - `terraform plan`
  - `kubectl get ...` outputs
  - the Argo CD sync status
  - GitHub Actions run results

## 3. Failure and reliability experiments (Stage 23)

Run in T-17.1 and recorded in `docs/testing-report.md`. Some are rehearsed earlier, in the task named in the last column.

| ID | Test | How | Expected | Rehearsed in |
| --- | --- | --- | --- | --- |
| TC-01 | Application crash | Delete or stop the application pod | Kubernetes restarts or replaces it | T-11.5 |
| TC-02 | Invalid application port | Configure an incorrect port | Health check fails | T-11.5 |
| TC-03 | Failed test | Introduce a failing unit test | CI pipeline fails | T-9.4 |
| TC-04 | Broken Docker build | Introduce an invalid Dockerfile instruction | Image build fails | T-9.4 |
| TC-05 | Vulnerable image | Scan an intentionally vulnerable test image | Trivy reports vulnerabilities; publishing blocked | T-10.5 |
| TC-06 | Unauthorized access | Call another team's API resource | HTTP 403 | T-5.3, T-16.1 |
| TC-07 | Invalid login | Wrong password | Login rejected (401) | T-4.2 |
| TC-08 | Missing token | Call a protected API without a JWT | HTTP 401 | T-4.3 |
| TC-09 | Incorrect image | Set an invalid image tag in Git | Deployment does not become ready | T-13.6 |
| TC-10 | GitOps change | Modify Helm values in Git | Argo CD detects the change and syncs | T-13.6 |
| TC-11 | Application rollback | Revert `devops-deployments` to the previous SHA | The previous version becomes active | T-17.2 |
| TC-12 | Database unavailable | Stop PostgreSQL (`docker compose stop`) | Backend reports a connection failure | T-3.4 |

Report entry format (Step 23.4):

```
Test ID: TC-01
Test Name: Application Crash Recovery
Initial Condition: Application is running.
Action: Delete the application pod.
Expected Result: Kubernetes creates a replacement pod.
Actual Result: <observed result>
Status: PASS / FAIL
```

## 4. Team isolation matrix (Step 22.5; automated in T-16.1)

| Experiment | Expected |
| --- | --- |
| Alpha developer views Alpha project | Allowed |
| Alpha developer views Beta project | Denied (403) |
| Beta developer views Beta project | Allowed |
| Beta developer modifies Alpha project | Denied (403) |
| Alpha Team Lead manages Alpha members | Allowed |
| Alpha Team Lead manages Beta members | Denied (403) |
| Administrator views both teams | Allowed |
| Alpha Team Lead assigns the Team Lead role, or changes their own membership | Denied (403); Admin only (ADR 0007) |

## 5. Definition of Done (every task)

1. The task's **Done when** condition in `docs/TASKS.md` is met and shown with commands and their output (or confirmed by the user for console-only checks).
2. All existing tests pass, and new tests were added where §2 requires them.
3. No secrets appear in code, logs or git (`git status` checked).
4. Docs are updated if behaviour, endpoints, schema, ports or names changed.
5. The task is ticked in `docs/TASKS.md`, logged in `docs/PROGRESS.md`, and a commit message `T-<P>.<n>: ...` is proposed.
