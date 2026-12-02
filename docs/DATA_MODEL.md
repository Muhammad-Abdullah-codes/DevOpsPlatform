# Data model (PostgreSQL)

Source: guide Steps 2.2, 4.4, 4.5, 14.2, 16.5, the approved additions `project_jobs` and `security_scans` (ADR 0003), and the role model in ADR 0007. Read this file before any change to `database/schema.sql` or any SQL.

- Database name: `devops_platform` (guide Step 4.4).
- It runs in Docker Compose on port 5432 with a named volume (ADR 0002).
- The schema lives in `database/schema.sql` (guide Step 4.5).

> **Status:** the tables, their purposes, their relationships, the role model, the job state machine and the append-only rules are agreed. Exact column types, check constraints and index definitions are finalised and approved in **T-3.2**. The column lists below are the required content for that task.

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

## 4. Columns (required content; final types in T-3.2)

### 4.1 Role model (ADR 0007)

| Table | Columns | Constraints and notes |
| --- | --- | --- |
| `users` | `id`, `name`, `email`, `password_hash`, `platform_role`, `is_active`, `token_version`*, `created_at`, `updated_at` | `email` unique. `platform_role` is `Admin` or `User`. Only an Admin can change it. Store the bcrypt hash only. *`token_version` exists only if PD-2 chooses server-side revocation by token version. |
| `teams` | `id`, `name`, `description`, `created_at`, `updated_at` | `name` unique (`Alpha Development Team`, `Beta Development Team`). |
| `team_members` | `id`, `team_id` -> teams, `user_id` -> users, `membership_role`, `created_at`, `updated_at` | Unique (`team_id`, `user_id`). `membership_role` is `Team Lead` or `Developer`. A user may belong to several teams with a different role in each. |

**Permissions:**
- An Admin's permissions are global and come from `users.platform_role`.
- All Team Lead and Developer permissions come from `team_members.membership_role` **for the team that owns the resource**. They are read from the database on each protected request (`docs/API.md` §1).

### 4.2 Catalogue and projects

| Table | Columns | Constraints and notes |
| --- | --- | --- |
| `templates` | `id`, `key`, `name`, `description`, `language`, `created_at`, `updated_at` | `key` unique: `node-template`, `python-template`. Seeded in T-3.5. |
| `environments` | `id`, `name`, `created_at`, `updated_at` | `name` unique: `staging`, `production`. Seeded in T-3.5. |
| `projects` | `id`, `name`, `description`, `team_id` -> teams, `template_id` -> templates, `created_by` -> users, `created_at`, `updated_at` | `name` unique. It is also the GitHub repo, image, Helm release and Deployment name (`customer-management`, `inventory-management`). A row is inserted **only when its job reaches `Completed`** (§6). |
| `repositories` | `id`, `project_id` -> projects, `name`, `url`, `default_branch`, `visibility`, `created_at`, `updated_at` | `project_id` unique (one repo per project). Inserted in the same transaction as the project. |

### 4.3 `project_jobs` (preserves the full request)

| Column | Notes |
| --- | --- |
| `id` | Primary key. Returned to the client as `jobId`. |
| `requested_name` | Requested project and repository name, validated before the job is created. |
| `description` | Requested description. |
| `team_id` -> teams | Team the project is requested for. |
| `template_id` -> templates | Selected template. |
| `requested_environment_id` -> environments | Requested target environment. |
| `repository_visibility` | Requested GitHub visibility. Allowed values are decided with PD-5 in T-7.1. |
| `requested_by` -> users | Requesting user. |
| `status` | `Pending`, `Generating`, `Creating repository`, `Pushing files`, `Completed` or `Failed` (Step 14.2). |
| `failed_step` | The status the job was in when it failed. Null unless `Failed`. |
| `error_message` | A sanitised, human-readable error (no tokens, keys or stack traces). Null unless `Failed`. |
| `repository_url` | Set as soon as the GitHub repo exists, so that an orphaned repo from a failed job can be found. |
| `project_id` -> projects | **Nullable.** Set only when the job completes and the `projects` row exists. |
| `started_at`, `finished_at` | When processing started and when the job reached `Completed` or `Failed`. |
| `created_at`, `updated_at` | Standard timestamps. |

Indexes go on `status`, `team_id` and `requested_by`. A partial unique index on `requested_name` covers active jobs (status not `Completed` and not `Failed`), so two concurrent requests cannot claim the same name.

### 4.4 Deployments and security scans

| Table | Columns | Constraints and notes |
| --- | --- | --- |
| `deployments` | `id`, `project_id` -> projects, `environment_id` -> environments, `image_tag` (commit SHA), `namespace`, `status`, `sync_status`, `deployed_at`, `created_at`, `updated_at` | `image_tag` is a commit SHA, never `latest`. Index on (`project_id`, `environment_id`, `deployed_at`). Fields come from Step 17.5. |
| `security_scans` | See §7. | |

## 5. `audit_logs` (append-only)

| Column | Notes |
| --- | --- |
| `id` | Primary key. |
| `user_id` -> users | Nullable, for failed logins with an unknown email. |
| `action` | E.g. `login`, `login_failed`, `logout`, `user_created`, `member_added`, `project_requested`. |
| `entity_type`, `entity_id` | The affected resource. |
| `details` | Small structured context, size-limited. Never passwords, tokens or keys. |
| `created_at` | The only timestamp. There is **no** `updated_at`. |

Existing audit events **cannot be modified or deleted**:
- The application only ever `INSERT`s into `audit_logs`, and no API endpoint updates or deletes them.
- T-3.2 chooses the database-level protection (e.g. a trigger that rejects `UPDATE` and `DELETE`, or revoking those privileges from the application's database role).
- Index on (`user_id`, `created_at`).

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
