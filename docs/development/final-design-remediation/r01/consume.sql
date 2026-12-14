UPDATE approval SET consumed_at = :now
 WHERE approval_id = :approval_id AND authenticated_subject = :authenticated_subject
   AND operation = :operation AND project_id = :project_id AND workspace_id = :workspace_id
   AND target_digest = :target_digest AND policy_revision = :policy_revision
   AND generation = :live_generation AND :trusted = 1
   AND not_before <= :now AND :now < expires_at
   AND consumed_at IS NULL AND revoked_at IS NULL;
