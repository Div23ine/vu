-- Remove the scan feature's tables and the invoice pointer at a scan job.
--
-- What goes, and in this order:
--   1. invoices.scan_job_id — the only column outside the scan tables that
--      references scan_jobs. Every invoice row stays; only the pointer goes.
--   2. scan_findings, scan_runs, review_gate_checks, review_decisions and
--      pentest_requests — the tables that reference scan_jobs.
--   3. scan_jobs — the parent, last.
-- Children go before parents so that no statement needs CASCADE: every foreign
-- key that points at scan_jobs is gone by the time scan_jobs itself is dropped.
-- The tables' own indexes, identity sequences and row-level security settings
-- go with them.
--
-- What stays: invoices, ledger rows and audit rows are never deleted here. The
-- scan-related enum types (scan_type, scan_priority, scan_environment,
-- scan_status, review_gate_state, review_decision, review_check_key,
-- finding_severity, finding_status, pentest_target_type, pentest_status,
-- payment_status) are deliberately left in place: finding_severity is shared
-- with advisories and threat intel, and an unused type costs nothing.
--
-- Back up the affected tables, including invoices(id, scan_job_id), before
-- applying this file; the rows in the dropped tables are not recoverable
-- afterwards.
--
-- NOTE TO THE OWNER: replace the text after `-- allow-destructive:` on every
-- statement below with the real ticket before this file is merged.

-- 1) Invoices keep every row; only the pointer to a scan job goes.
ALTER TABLE invoices DROP COLUMN scan_job_id -- allow-destructive: remove-scan-jobs
;

-- 2) Child tables before their parent.
DROP TABLE scan_findings -- allow-destructive: remove-scan-jobs
;
DROP TABLE scan_runs -- allow-destructive: remove-scan-jobs
;
DROP TABLE review_gate_checks -- allow-destructive: remove-scan-jobs
;
DROP TABLE review_decisions -- allow-destructive: remove-scan-jobs
;
DROP TABLE pentest_requests -- allow-destructive: remove-scan-jobs
;
DROP TABLE scan_jobs -- allow-destructive: remove-scan-jobs
;
