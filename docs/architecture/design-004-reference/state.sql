-- DESIGN-004 reference schema; not a production migration.
PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE project (id TEXT PRIMARY KEY NOT NULL, schema_version INTEGER NOT NULL CHECK(schema_version=1));
CREATE TABLE workspace (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES project(id), root_identity TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0));
CREATE TABLE snapshot (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), manifest_digest TEXT NOT NULL, completeness TEXT NOT NULL CHECK(completeness IN ('COMPLETE','PARTIAL','UNKNOWN')), UNIQUE(workspace_id,id));
CREATE TABLE artifact (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), digest TEXT NOT NULL, byte_count INTEGER NOT NULL CHECK(byte_count>=0), sensitivity TEXT NOT NULL CHECK(sensitivity IN ('PUBLIC','PROJECT','CONFIDENTIAL','SECRET','UNKNOWN')), availability TEXT NOT NULL CHECK(availability IN ('AVAILABLE','REDACTED','EXPIRED','MISSING','QUARANTINED')), UNIQUE(workspace_id,id));
CREATE TABLE requirement (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL CHECK(revision>=0), body TEXT NOT NULL);
CREATE TABLE task (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), requirement_id TEXT REFERENCES requirement(id), revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0), claim_epoch INTEGER NOT NULL DEFAULT 0 CHECK(claim_epoch>=0), state TEXT NOT NULL CHECK(state IN ('PENDING','READY','CLAIMED','RUNNING','VERIFYING','REVIEW_REQUIRED','MERGE_READY','COMPLETED','BLOCKED','FAILED','SUSPENDED','CANCELLED')), UNIQUE(workspace_id,id));
CREATE TABLE task_dependency (task_id TEXT NOT NULL REFERENCES task(id), predecessor_id TEXT NOT NULL REFERENCES task(id), PRIMARY KEY(task_id,predecessor_id), CHECK(task_id<>predecessor_id));
CREATE TABLE run (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), snapshot_id TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('STARTED','EXITED','SIGNALED','TIMEOUT','CANCELLED','INTERRUPTED','UNKNOWN','SPAWN_FAILED')), exit_code INTEGER, FOREIGN KEY(workspace_id,snapshot_id) REFERENCES snapshot(workspace_id,id), UNIQUE(workspace_id,id), CHECK((state='EXITED' AND exit_code IS NOT NULL) OR (state<>'EXITED' AND exit_code IS NULL)));
CREATE TABLE evidence (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL, run_id TEXT NOT NULL, artifact_id TEXT, policy_digest TEXT NOT NULL, FOREIGN KEY(workspace_id,run_id) REFERENCES run(workspace_id,id), FOREIGN KEY(workspace_id,artifact_id) REFERENCES artifact(workspace_id,id), UNIQUE(workspace_id,id));
CREATE TABLE verdict (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL, snapshot_id TEXT NOT NULL, policy_digest TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('PASS','PARTIAL','FAIL','BLOCKED','NOT_RUN','STALE')), FOREIGN KEY(workspace_id,snapshot_id) REFERENCES snapshot(workspace_id,id), UNIQUE(workspace_id,id));
CREATE TABLE verdict_evidence (workspace_id TEXT NOT NULL, verdict_id TEXT NOT NULL, evidence_id TEXT NOT NULL, PRIMARY KEY(workspace_id,verdict_id,evidence_id), FOREIGN KEY(workspace_id,verdict_id) REFERENCES verdict(workspace_id,id), FOREIGN KEY(workspace_id,evidence_id) REFERENCES evidence(workspace_id,id));
CREATE TABLE memory (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), kind TEXT NOT NULL, body TEXT NOT NULL, source_ref TEXT NOT NULL, evidence_id TEXT, fact_status TEXT NOT NULL CHECK(fact_status IN ('ASSERTED','OBSERVED','VERIFIED','HYPOTHESIS','REJECTED')), freshness TEXT NOT NULL CHECK(freshness IN ('CURRENT','STALE','UNKNOWN')), FOREIGN KEY(workspace_id,evidence_id) REFERENCES evidence(workspace_id,id), CHECK(fact_status<>'VERIFIED' OR evidence_id IS NOT NULL));
-- Candidate DDL for new disposable databases only.
CREATE UNIQUE INDEX workspace_project ON workspace(project_id,id);
CREATE TABLE approval (
  approval_id TEXT PRIMARY KEY NOT NULL,
  authenticated_subject TEXT NOT NULL, operation TEXT NOT NULL,
  project_id TEXT NOT NULL, workspace_id TEXT NOT NULL,
  target_digest TEXT NOT NULL, policy_revision TEXT NOT NULL,
  generation TEXT NOT NULL, issued_at INTEGER NOT NULL,
  not_before INTEGER NOT NULL, expires_at INTEGER NOT NULL,
  consumed_at INTEGER, revoked_at INTEGER,
  approval_state TEXT GENERATED ALWAYS AS
    (CASE WHEN revoked_at IS NOT NULL THEN 'REVOKED'
          WHEN consumed_at IS NOT NULL THEN 'CONSUMED' ELSE 'UNUSED' END) VIRTUAL,
  FOREIGN KEY(project_id,workspace_id) REFERENCES workspace(project_id,id),
  CHECK (issued_at <= not_before AND not_before < expires_at),
  CHECK (consumed_at IS NULL OR (consumed_at >= not_before AND consumed_at < expires_at)),
  CHECK (revoked_at IS NULL OR revoked_at >= issued_at),
  CHECK (length(trim(generation)) > 0)
) STRICT;

-- JSON payload includes exact case IDs, configuration and protected minima.
CREATE TABLE verification_plan (
  workspace_id TEXT NOT NULL REFERENCES workspace(id),
  plan_id TEXT NOT NULL, plan_revision TEXT NOT NULL, plan_digest TEXT NOT NULL,
  requirement_ids TEXT NOT NULL, required_check_ids TEXT NOT NULL,
  protected_oracle_digest TEXT NOT NULL, input_snapshot_digest TEXT NOT NULL,
  tool_identity TEXT NOT NULL, environment_digest TEXT NOT NULL,
  policy_revision TEXT NOT NULL, expected_result_contract TEXT NOT NULL,
  PRIMARY KEY(workspace_id,plan_id,plan_revision),
  UNIQUE(workspace_id,plan_digest)
) STRICT;
CREATE TABLE verification_binding (
  workspace_id TEXT NOT NULL, verdict_id TEXT NOT NULL, plan_digest TEXT NOT NULL,
  PRIMARY KEY(workspace_id,verdict_id),
  FOREIGN KEY(workspace_id,verdict_id) REFERENCES verdict(workspace_id,id),
  FOREIGN KEY(workspace_id,plan_digest) REFERENCES verification_plan(workspace_id,plan_digest)
) STRICT;
CREATE TABLE usage_event (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), metric TEXT NOT NULL, unit TEXT NOT NULL, value REAL, measurement TEXT NOT NULL CHECK(measurement IN ('MEASURED','REPORTED','ESTIMATED','UNKNOWN')), CHECK((measurement='UNKNOWN' AND value IS NULL) OR (measurement<>'UNKNOWN' AND value IS NOT NULL AND value>=0)));
CREATE TABLE audit_event (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), action TEXT NOT NULL, outcome TEXT NOT NULL, occurred_at INTEGER NOT NULL);
CREATE TABLE outbox (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES workspace(id), event_type TEXT NOT NULL, aggregate_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>=0), dispatched_at INTEGER);
CREATE INDEX task_workspace_state ON task(workspace_id,state);
CREATE INDEX run_workspace_state ON run(workspace_id,state);
CREATE INDEX outbox_pending ON outbox(dispatched_at);
PRAGMA user_version = 1;
COMMIT;
