-- Remove the final database-level remnants of Scan Jobs.
-- Scan audit entries are deliberately retained: the audit chain is append-only
-- and historical events must remain verifiable. Scan-specific inbox and
-- preference rows are disposable and are removed before narrowing the enum.
DELETE FROM notifications
 WHERE event::text IN ('scan_completed', 'job_awaiting_review', 'critical_finding');
DELETE FROM notification_preferences
 WHERE event::text IN ('scan_completed', 'job_awaiting_review', 'critical_finding');

-- PostgreSQL cannot remove enum labels in place. Rebuild the enum after both
-- dependent columns have been converted to text, then restore their type.
ALTER TABLE notifications
  ALTER COLUMN event TYPE text USING event::text -- allow-destructive: remove-scan-jobs
;
ALTER TABLE notification_preferences
  ALTER COLUMN event TYPE text USING event::text -- allow-destructive: remove-scan-jobs
;

DROP TYPE notification_event;
CREATE TYPE notification_event AS ENUM (
  'signin_new_device',
  'credentials_changed',
  'failed_auth',
  'advisory_broadcast',
  'threat_level_change',
  'content_awaiting_moderation',
  'team_member_provisioned',
  'weekly_digest'
);

ALTER TABLE notifications
  ALTER COLUMN event TYPE notification_event USING event::notification_event -- allow-destructive: remove-scan-jobs
;
ALTER TABLE notification_preferences
  ALTER COLUMN event TYPE notification_event USING event::notification_event -- allow-destructive: remove-scan-jobs
;

-- These enums belonged exclusively to the removed scan queue/review workflow.
-- finding_severity is intentionally retained: advisories and content still use it.
DROP TYPE IF EXISTS scan_type;
DROP TYPE IF EXISTS scan_priority;
DROP TYPE IF EXISTS scan_environment;
DROP TYPE IF EXISTS scan_status;
DROP TYPE IF EXISTS review_gate_state;
DROP TYPE IF EXISTS review_decision;
DROP TYPE IF EXISTS review_check_key;
DROP TYPE IF EXISTS finding_status;
DROP TYPE IF EXISTS pentest_target_type;
DROP TYPE IF EXISTS pentest_status;
