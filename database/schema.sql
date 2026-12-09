-- DevOps Platform PostgreSQL Schema (11 tables)
-- Matches docs/DATA_MODEL.md (finalised in T-3.2)

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only: % is not permitted', TG_OP;
END;
$$ LANGUAGE plpgsql;

-- 1. users
CREATE TABLE users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  platform_role TEXT NOT NULL CHECK (platform_role IN ('Admin', 'User')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  token_version INTEGER NOT NULL DEFAULT 1 CHECK (token_version >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. teams
CREATE TABLE teams (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_teams_updated_at
  BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3. team_members
CREATE TABLE team_members (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_role TEXT NOT NULL CHECK (membership_role IN ('Team Lead', 'Developer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (team_id, user_id)
);

CREATE INDEX idx_team_members_team_id ON team_members (team_id);
CREATE INDEX idx_team_members_user_id ON team_members (user_id);

CREATE TRIGGER trg_team_members_updated_at
  BEFORE UPDATE ON team_members
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. templates
CREATE TABLE templates (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_templates_updated_at
  BEFORE UPDATE ON templates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5. environments
CREATE TABLE environments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_environments_updated_at
  BEFORE UPDATE ON environments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6. projects
CREATE TABLE projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  team_id BIGINT NOT NULL REFERENCES teams(id),
  template_id BIGINT NOT NULL REFERENCES templates(id),
  created_by BIGINT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_team_id ON projects (team_id);
CREATE INDEX idx_projects_template_id ON projects (template_id);
CREATE INDEX idx_projects_created_by ON projects (created_by);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 7. repositories
CREATE TABLE repositories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id BIGINT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  default_branch TEXT NOT NULL DEFAULT 'main',
  visibility TEXT NOT NULL CHECK (visibility IN ('private', 'public', 'internal')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_repositories_updated_at
  BEFORE UPDATE ON repositories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 8. project_jobs
CREATE TABLE project_jobs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requested_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  team_id BIGINT NOT NULL REFERENCES teams(id),
  template_id BIGINT NOT NULL REFERENCES templates(id),
  requested_environment_id BIGINT NOT NULL REFERENCES environments(id),
  repository_visibility TEXT NOT NULL CHECK (repository_visibility IN ('private', 'public', 'internal')),
  requested_by BIGINT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Generating', 'Creating repository', 'Pushing files', 'Completed', 'Failed')),
  failed_step TEXT,
  error_message TEXT,
  repository_url TEXT,
  project_id BIGINT REFERENCES projects(id),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_jobs_status ON project_jobs (status);
CREATE INDEX idx_project_jobs_team_id ON project_jobs (team_id);
CREATE INDEX idx_project_jobs_requested_by ON project_jobs (requested_by);
CREATE UNIQUE INDEX idx_project_jobs_active_requested_name
  ON project_jobs (requested_name)
  WHERE status NOT IN ('Completed', 'Failed');

CREATE TRIGGER trg_project_jobs_updated_at
  BEFORE UPDATE ON project_jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 9. deployments
CREATE TABLE deployments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  environment_id BIGINT NOT NULL REFERENCES environments(id),
  image_tag TEXT NOT NULL CHECK (image_tag <> 'latest' AND length(trim(image_tag)) > 0),
  namespace TEXT NOT NULL,
  status TEXT NOT NULL,
  sync_status TEXT NOT NULL,
  deployed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deployments_project_env_time
  ON deployments (project_id, environment_id, deployed_at DESC);

CREATE TRIGGER trg_deployments_updated_at
  BEFORE UPDATE ON deployments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 10. security_scans
CREATE TABLE security_scans (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  commit_sha TEXT NOT NULL,
  image_ref TEXT NOT NULL,
  image_digest TEXT,
  scanned_at TIMESTAMPTZ NOT NULL,
  scanner_version TEXT NOT NULL,
  scan_status TEXT NOT NULL CHECK (scan_status IN ('completed', 'error')),
  critical_count INTEGER NOT NULL DEFAULT 0 CHECK (critical_count >= 0),
  high_count INTEGER NOT NULL DEFAULT 0 CHECK (high_count >= 0),
  medium_count INTEGER NOT NULL DEFAULT 0 CHECK (medium_count >= 0),
  low_count INTEGER NOT NULL DEFAULT 0 CHECK (low_count >= 0),
  unknown_count INTEGER NOT NULL DEFAULT 0 CHECK (unknown_count >= 0),
  policy_result TEXT NOT NULL CHECK (policy_result IN ('passed', 'blocked')),
  workflow_run_url TEXT NOT NULL,
  report_ref TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, commit_sha, scanned_at)
);

CREATE INDEX idx_security_scans_project_scanned_at
  ON security_scans (project_id, scanned_at DESC);

CREATE TRIGGER trg_security_scans_updated_at
  BEFORE UPDATE ON security_scans
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 11. audit_logs (append-only; no updated_at)
CREATE TABLE audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(details) <= 8192),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_created_at ON audit_logs (user_id, created_at DESC);
CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
