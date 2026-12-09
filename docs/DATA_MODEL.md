# Data model (PostgreSQL)

Source: guide Steps 2.2, 4.4, 4.5, 14.2, 16.5, the approved additions `project_jobs` and `security_scans` (ADR 0003), and the role model in ADR 0007. Read this file before any change to `database/schema.sql` or any SQL.

- Database name: `devops_platform` (guide Step 4.4).
- It runs in Docker Compose on port 5432 with a named volume (ADR 0002).
- The schema lives in `database/schema.sql` (guide Step 4.5).

> **Status:** Finalised in T-3.2 (approved as written by the user). All 11 tables, exact PostgreSQL types, check/unique constraints, indexes, and the `audit_logs` append-only trigger are specified below and implemented in `database/schema.sql` (T-3.3).

## 1. Tables (11)

| # | Table | Purpose | Source |
| --- | --- | --- | --- |
| 1 | `users` | User accounts and platform role | Step 2.2, ADR 0007 |
| 2 | `teams` | Development teams | Step 2.2 |
| 3 | `team_members` | Team membership and team role | Step 2.2, ADR 0007 |
| 4 | `projects` | Registered (successfully created) projects | Step 2.2 |
| 5 | `templates` | Project templates | Step 2.2 |
| 6 | `repositories` | GitHub repositories | Step 2.2 |
| 7 | `deployments` | Deployment history | Step 2.2 |
| 8 | `environments` | Staging and production | Step 2.2 |
| 9 | `audit_logs` | User activities (append-only) | Step 2.2 |
| 10 | `project_jobs` | Project creation requests and their job status | Step 14.2, ADR 0003 |
| 11 | `security_scans` | Trivy scan results per image | Step 16.5, ADR 0003 |

## 2. Rules for every table (guide Step 4.5)

- A primary key on every table.
- Foreign keys for every relationship in §3.
- Unique and check constraints where noted.
- **Timestamps:** every table has `created_at` and `updated_at`, **except `audit_logs`**. It is append-only and has `created_at` only (§5).
- Indexes on foreign keys and on columns used for filtering (team, project, status, time).

## 3. Relationships (ER, agreed)

```mermaid
erDiagram
    users ||--o{ team_members : "has memberships"
    teams ||--o{ team_members : "has members"
    teams ||--o{ projects : "owns"
    templates ||--o{ projects : "generated from"
    users ||--o{ projects : "created by"
    projects ||--o| repositories : "has"
    users ||--o{ project_jobs : "requested by"
    teams ||--o{ project_jobs : "requested for"
    templates ||--o{ project_jobs : "uses"
    environments ||--o{ project_jobs : "requested environment"
    projects |o--o{ project_jobs : "result of"
    projects ||--o{ deployments : "deployed as"
    environments ||--o{ deployments : "target"
    projects ||--o{ security_scans : "scanned"
    users |o--o{ audit_logs : "performed"

    users {
        bigint id PK
        text email UK
        text platform_role "Admin or User"
        boolean is_active
    }
    team_members {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
        text membership_role "Team Lead or Developer"
    }
    project_jobs {
        bigint id PK
        text requested_name
        text status
        bigint project_id FK "nullable until Completed"
    }
    security_scans {
        bigint id PK
        bigint project_id FK
        text commit_sha
        text policy_result "passed or blocked"
    }
    audit_logs {
        bigint id PK
        bigint user_id FK "nullable"
        timestamptz created_at
    }
```

The ER diagram shows only key attributes. The full column lists are in §4.

## 4. Columns and exact PostgreSQL types (finalised in T-3.2)

Common conventions across all tables:
- Primary keys: `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
- Timestamps: `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` (except `audit_logs`, which has `created_at` only).
- `updated_at` is maintained by a `BEFORE UPDATE` trigger `set_updated_at()` on every mutable table.

### 4.1 Role model (ADR 0007)

| Table | Columns and exact types | Constraints and indexes |
| --- | --- | --- |
| `users` | `id BIGINT PK`, `name TEXT NOT NULL`, `email TEXT NOT NULL`, `password_hash TEXT NOT NULL`, `platform_role TEXT NOT NULL`, `is_active BOOLEAN NOT NULL DEFAULT TRUE`, `token_version INTEGER NOT NULL DEFAULT 1`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (email)`. `CHECK (platform_role IN ('Admin', 'User'))`. `CHECK (token_version >= 1)`. `token_version` supports server-side revocation on logout (ADR 0008, PD-2). |
| `teams` | `id BIGINT PK`, `name TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (name)` (`Alpha Development Team`, `Beta Development Team`). |
| `team_members` | `id BIGINT PK`, `team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE CASCADE`, `user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE`, `membership_role TEXT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (team_id, user_id)`. `CHECK (membership_role IN ('Team Lead', 'Developer'))`. Indexes: `idx_team_members_team_id`, `idx_team_members_user_id`. |

**Permissions:**
- An Admin's permissions are global and come from `users.platform_role`.
- All Team Lead and Developer permissions come from `team_members.membership_role` **for the team that owns the resource**. They are read from the database on each protected request (`docs/API.md` §1).

### 4.2 Catalogue and projects

| Table | Columns and exact types | Constraints and indexes |
| --- | --- | --- |
| `templates` | `id BIGINT PK`, `key TEXT NOT NULL`, `name TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `language TEXT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (key)`: `node-template`, `python-template`. Seeded in T-3.5. |
| `environments` | `id BIGINT PK`, `name TEXT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (name)`: `staging`, `production`. Seeded in T-3.5. |
| `projects` | `id BIGINT PK`, `name TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `team_id BIGINT NOT NULL REFERENCES teams(id)`, `template_id BIGINT NOT NULL REFERENCES templates(id)`, `created_by BIGINT NOT NULL REFERENCES users(id)`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (name)`. Indexes: `idx_projects_team_id`, `idx_projects_template_id`, `idx_projects_created_by`. Inserted **only when its job reaches `Completed`** (§6). |
| `repositories` | `id BIGINT PK`, `project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE`, `name TEXT NOT NULL`, `url TEXT NOT NULL`, `default_branch TEXT NOT NULL DEFAULT 'main'`, `visibility TEXT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (project_id)`. `CHECK (visibility IN ('private', 'public', 'internal'))`. Inserted in the same transaction as the project. |

### 4.3 `project_jobs` (preserves the full request)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` | Returned to the client as `jobId`. |
| `requested_name` | `TEXT NOT NULL` | Requested project and repository name, validated before the job is created. |
| `description` | `TEXT NOT NULL DEFAULT ''` | Requested description. |
| `team_id` | `BIGINT NOT NULL REFERENCES teams(id)` | Team the project is requested for. |
| `template_id` | `BIGINT NOT NULL REFERENCES templates(id)` | Selected template. |
| `requested_environment_id` | `BIGINT NOT NULL REFERENCES environments(id)` | Requested target environment. |
| `repository_visibility` | `TEXT NOT NULL CHECK (repository_visibility IN ('private', 'public', 'internal'))` | Requested GitHub visibility. |
| `requested_by` | `BIGINT NOT NULL REFERENCES users(id)` | Requesting user. |
| `status` | `TEXT NOT NULL CHECK (status IN ('Pending', 'Generating', 'Creating repository', 'Pushing files', 'Completed', 'Failed'))` | Forward-only state machine (Step 14.2). |
| `failed_step` | `TEXT` | The status the job was in when it failed. Null unless `Failed`. |
| `error_message` | `TEXT` | Sanitised, human-readable error (no tokens, keys or stack traces). Null unless `Failed`. |
| `repository_url` | `TEXT` | Set as soon as the GitHub repo exists, so that an orphaned repo from a failed job can be found. |
| `project_id` | `BIGINT REFERENCES projects(id)` | **Nullable.** Set only when the job completes and the `projects` row exists. |
| `started_at`, `finished_at` | `TIMESTAMPTZ` | When processing started and when the job reached `Completed` or `Failed`. |
| `created_at`, `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Standard timestamps. |

Indexes: `idx_project_jobs_status`, `idx_project_jobs_team_id`, `idx_project_jobs_requested_by`, and partial unique index `idx_project_jobs_active_requested_name` on `(requested_name) WHERE status NOT IN ('Completed', 'Failed')`.

### 4.4 Deployments and security scans

| Table | Columns and exact types | Constraints and indexes |
| --- | --- | --- |
| `deployments` | `id BIGINT PK`, `project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE`, `environment_id BIGINT NOT NULL REFERENCES environments(id)`, `image_tag TEXT NOT NULL`, `namespace TEXT NOT NULL`, `status TEXT NOT NULL`, `sync_status TEXT NOT NULL`, `deployed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `CHECK (image_tag <> 'latest' AND length(trim(image_tag)) > 0)`. Index: `idx_deployments_project_env_time (project_id, environment_id, deployed_at DESC)`. |
| `security_scans` | `id BIGINT PK`, `project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE`, `commit_sha TEXT NOT NULL`, `image_ref TEXT NOT NULL`, `image_digest TEXT`, `scanned_at TIMESTAMPTZ NOT NULL`, `scanner_version TEXT NOT NULL`, `scan_status TEXT NOT NULL`, `critical_count INTEGER NOT NULL DEFAULT 0`, `high_count INTEGER NOT NULL DEFAULT 0`, `medium_count INTEGER NOT NULL DEFAULT 0`, `low_count INTEGER NOT NULL DEFAULT 0`, `unknown_count INTEGER NOT NULL DEFAULT 0`, `policy_result TEXT NOT NULL`, `workflow_run_url TEXT NOT NULL`, `report_ref TEXT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (project_id, commit_sha, scanned_at)`. `CHECK (scan_status IN ('completed', 'error'))`. `CHECK (policy_result IN ('passed', 'blocked'))`. `CHECK` all counts `>= 0`. Index: `idx_security_scans_project_scanned_at (project_id, scanned_at DESC)`. |

## 5. `audit_logs` (append-only)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` | Primary key. |
| `user_id` | `BIGINT REFERENCES users(id)` | Nullable, for failed logins with an unknown email. |
| `action` | `TEXT NOT NULL` | E.g. `login`, `login_failed`, `logout`, `user_created`, `member_added`, `project_requested`. |
| `entity_type` | `TEXT` | The affected resource type. |
| `entity_id` | `TEXT` | The affected resource identifier. |
| `details` | `JSONB NOT NULL DEFAULT '{}'::jsonb` | Small structured context (`CHECK (pg_column_size(details) <= 8192)`). Never passwords, tokens or keys. |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | The only timestamp. There is **no** `updated_at`. |

Existing audit events **cannot be modified or deleted**:
- The application only ever `INSERT`s into `audit_logs`, and no API endpoint updates or deletes them.
- **Database-level protection (T-3.2):** a `BEFORE UPDATE OR DELETE` trigger (`trg_audit_logs_immutable` calling `prevent_audit_log_mutation()`) raises an exception on any `UPDATE` or `DELETE` against `audit_logs`.
- Index: `idx_audit_logs_user_created_at (user_id, created_at DESC)` and `idx_audit_logs_created_at (created_at DESC)`.

## 6. Project creation job: state machine and failure handling

```mermaid
stateDiagram-v2
    [*] --> Pending : POST /api/projects accepted (202)
    Pending --> Generating
    Generating --> CreatingRepository
    CreatingRepository --> PushingFiles
    PushingFiles --> Completed
    Pending --> Failed
    Generating --> Failed
    CreatingRepository --> Failed
    PushingFiles --> Failed
    Completed --> [*]
    Failed --> [*]
```

In the database, `CreatingRepository` is stored as `Creating repository` and `PushingFiles` as `Pushing files`.

**Transitions:**
- Only forward transitions along the path above, or to `Failed` from any non-terminal state. `Completed` and `Failed` are terminal and never change again.
- Each transition updates `status` and `updated_at`. `started_at` is set on leaving `Pending`, and `finished_at` on reaching a terminal state.

**Completion:** on `Completed`, the `projects` and `repositories` rows are inserted and `project_jobs.project_id` is set, **in one transaction**.

**Failure:**
- On `Failed`, record `failed_step` and a sanitised `error_message`.
- No `projects` row is created, so a failed job never appears as a project.
- Failed jobs stay in `project_jobs` as history. They are listed in the job history and visible to the requester and the team.
- The temporary workspace is always cleaned up.
- If the GitHub repo was already created (`repository_url` is set), it is **not** deleted automatically. The job's error tells the user to delete or rename it before retrying.
- A retry is a new job.

## 7. `security_scans` (one row per scanned image)

| Column | Notes |
| --- | --- |
| `id` | Primary key. |
| `project_id` -> projects | Scanned application. |
| `commit_sha` | Commit the image was built from. |
| `image_ref` | E.g. `ghcr.io/OWNER/customer-management:<sha>`. |
| `image_digest` | `sha256:...`. Nullable, because a blocked image is never pushed and may have no registry digest. |
| `scanned_at` | Scan timestamp. |
| `scanner_version` | Trivy version that produced the result. |
| `scan_status` | Did the scan itself run: `completed` or `error`. |
| `critical_count`, `high_count`, `medium_count`, `low_count`, `unknown_count` | Severity counts. |
| `policy_result` | `passed` or `blocked` (CRITICAL or HIGH blocks; Step 16.4). |
| `workflow_run_url` | Link to the GitHub Actions run that performed the scan. |
| `report_ref` | Reference to the full Trivy JSON report stored **outside the database** (e.g. the GitHub Actions artifact ID or name of that run). |
| `created_at`, `updated_at` | Standard timestamps. |

- The full JSON report is **not** stored in a database text column. Only the counts and the reference are kept. Note that GitHub artifacts expire under the repo's retention setting, so keep the counts as the durable record.
- Unique (`project_id`, `commit_sha`, `scanned_at`). Index on (`project_id`, `scanned_at`).
- **Ingestion is PD-9** (decided in T-10.6). The intended direction is in `docs/ARCHITECTURE.md` §12.

## 8. Seed data

- **Reference data (T-3.5):** `templates` (2 rows) and `environments` (`staging`, `production`).
- **First Admin (T-4.1):** a `users` row with `platform_role = Admin`, created by the secure seed/setup procedure and never stored in `schema.sql` or git.
- Everything else (users, teams, memberships) is created through the portal (Stage 22).

## 9. Change policy

- Any schema change updates `database/schema.sql` **and** this file in the same commit.
- The approach for changing an existing database (PD-16) is decided in T-3.3.
