-- Self-service scan policy acceptance. Legacy / converted engagements retain their signed document.
ALTER TABLE scan_jobs
  ADD COLUMN IF NOT EXISTS self_service_authorised_at timestamptz,
  ADD COLUMN IF NOT EXISTS self_service_authorised_by uuid REFERENCES profiles (id),
  ADD COLUMN IF NOT EXISTS self_service_policy_version text;

ALTER TABLE scan_jobs
  ADD CONSTRAINT scan_jobs_self_service_attestation_check
  CHECK (
    (self_service_authorised_at IS NULL AND self_service_authorised_by IS NULL AND self_service_policy_version IS NULL)
    OR
    (self_service_authorised_at IS NOT NULL AND self_service_authorised_by IS NOT NULL AND self_service_policy_version IS NOT NULL)
  );

CREATE INDEX IF NOT EXISTS scan_jobs_self_service_authorised_idx
  ON scan_jobs (org_id, requested_at DESC)
  WHERE self_service_authorised_at IS NOT NULL;
