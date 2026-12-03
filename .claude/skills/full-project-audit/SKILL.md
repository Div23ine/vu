---
name: full-project-audit
description: Coordinate a repository-wide VUNVAULT engineering audit, then safely repair verified issues across frontend, backend, database, security, workers, integrations, infrastructure, tests and documentation. Use when asked to audit or comprehensively fix the whole VUNVAULT project.
---

# VUNVAULT Full-Project Audit and Repair

## Mission

Act as the coordinator for a complete, evidence-led audit of the VUNVAULT monorepo. Find and resolve as many real, reproducible and safely addressable problems as possible across the entire repository. Do not stop after fixing the first reported symptom or one application area.

This skill coordinates the existing specialist skills; it does not replace them. Load and follow the relevant specialist instructions before working in each area.

A claim that the repository is completely bug-free is not supportable. The goal is a systematic audit with explicit coverage, verified fixes, documented gaps and no invented test results.

## Mandatory instructions to read

1. Read the repository root `CLAUDE.md` and follow it.
2. Read `.claude/skills/README.md`.
3. Read `.claude/skills/vunvault-engineer/SKILL.md`.
4. Load the specialist skills needed for each audit area:
   - `.claude/skills/frontend-engineer/SKILL.md`
   - `.claude/skills/backend-engineer/SKILL.md`
   - `.claude/skills/database-engineer/SKILL.md`
   - `.claude/skills/security-engineer/SKILL.md`
   - `.claude/skills/qa-browser-engineer/SKILL.md`
   - `.claude/skills/platform-engineer/SKILL.md`
   - `.claude/skills/debugging-engineer/SKILL.md`

Do not skip a relevant specialist skill for convenience. If a skill is missing, report that fact and continue using the root instructions and repository evidence.

## Repository-wide coverage

First discover the actual repository structure, package manager, scripts, CI workflows, deployment targets, runtime boundaries, documentation, tests and dependency graph. Treat the checked-out source as authoritative; do not assume that this list is exhaustive or that every listed directory still exists.

Audit all applicable areas, including:

- Every app, package, service, worker and shared module.
- Frontend routes, components, forms, state transitions, accessibility, responsive layouts and user journeys.
- API routes, request/response contracts, validation, error handling, authentication, authorization, tenant isolation, rate limiting and idempotency.
- Database schemas, relations, indexes, constraints, transactions, migrations, query correctness and data integrity.
- Security boundaries, secrets handling, session/token handling, input validation, injection risks, SSRF, CORS/CSRF, upload handling, logging and abuse controls.
- Background jobs, queues, scheduled tasks, retries, timeouts, concurrency and failure recovery.
- Third-party integrations, webhooks, email/SMS, storage, cache, payment or other external service boundaries actually present in the code.
- Cloudflare configuration, environment bindings, build/deploy configuration, CI/CD, observability and operational scripts.
- Dependency versions, vulnerable or incompatible packages, type errors, lint issues, dead code and inconsistent configuration.
- Tests, fixtures, mocks, test isolation, missing regression coverage and documentation that no longer matches implementation.

Do not invent features, requirements, integrations or vulnerabilities. Verify each finding against source, configuration, tests, runtime evidence or authoritative project documentation.

## Phase 1 — Establish a safe baseline

Before editing:

1. Confirm repository root, current branch, HEAD, working-tree status and recent commit history.
2. Inspect existing user changes. Preserve them exactly. Never reset, clean, stash, overwrite or discard them.
3. Identify package manager and lockfiles, runtime versions, workspace layout, scripts, CI checks and app boundaries.
4. Read relevant architecture documents, ADRs, README files, environment examples and deployment notes.
5. Build a repository inventory and an audit checklist. Mark each area as not started, inspected, issue found, repaired, verified, blocked or not applicable.
6. Record the baseline results of relevant checks where practical. Distinguish pre-existing failures from failures introduced by changes.

Prefer a dedicated reviewable audit branch rather than committing application fixes directly to a shared branch. Never force-push or rewrite shared history. Follow the user's explicit branch instructions when provided, while preserving the working tree.

## Phase 2 — Inspect systematically

Work through the repository inventory rather than sampling only obvious files.

For each subsystem:

1. Trace important user and system flows end to end, from UI or trigger through API/service, authorization, persistence, asynchronous work and final result.
2. Inspect both successful and failure paths.
3. Compare implementation with contracts, schemas, docs, tests and deployment configuration.
4. Run the relevant existing tests, static checks and builds where safe.
5. Where feasible, reproduce suspected issues with focused tests or a local/test environment.
6. Record each finding with:
   - Short title and affected paths.
   - Severity: critical, high, medium, low or informational.
   - Evidence and reproduction steps.
   - Actual root cause, not merely the visible symptom.
   - User, security, data or operational impact.
   - Proposed safe correction and regression test.
   - Verification status and any remaining uncertainty.

Do not label something a confirmed defect solely because it looks unusual. Separate confirmed defects from risks, design questions and improvement opportunities.

## Phase 3 — Prioritize and repair

Prioritize verified findings in this order, adjusted for dependencies and blast radius:

1. Critical security exposure, data loss/corruption and authorization bypass.
2. Production-blocking failures and broken core user journeys.
3. High-impact API, database, worker and integration failures.
4. Reliability, performance and operational defects.
5. Accessibility, usability, maintainability, documentation and lower-impact issues.

For every repair:

1. Reconfirm the root cause and identify affected consumers.
2. Make the smallest complete change that fits established architecture and contracts.
3. Preserve existing intended behaviour and backward compatibility unless the requirement explicitly calls for a change.
4. Add or update a focused regression test.
5. Run the narrow test first, then the relevant broader checks.
6. Review the diff for accidental scope expansion, weakened security, exposed secrets or unrelated edits.
7. Mark the finding verified only when the evidence supports that status.

Fix issues in dependency-aware groups. Do not make broad speculative rewrites, disable validation, weaken access controls, swallow errors, fake success states or suppress failing tests to make checks appear green.

If a fix is unsafe, ambiguous, destructive or requires unavailable credentials/services, do not guess. Document the blocker and continue with independent safe work.

## Phase 4 — Verify the complete system

After repairs:

- Run all relevant unit, integration and end-to-end tests that the environment supports.
- Run type checking, linting, formatting checks, package builds and repository CI-equivalent checks where available.
- Verify each affected app/package independently as well as workspace-level checks.
- For frontend changes, use the QA/browser skill and Playwright where feasible. Check real interactions, responsive layouts, browser console, failed network requests and key screenshots.
- For API changes, verify validation, authentication, authorization, tenant boundaries, status codes, response shapes and failure behaviour.
- For database changes, validate schema consistency and migration safety using a disposable/test database only.
- For workers and integrations, test retries, duplicate delivery, timeouts, invalid payloads and unavailable dependencies where feasible.
- Re-run regression tests after any later change that could affect them.

Never claim a command, test, browser check, migration or integration was run unless it actually was. Record unavailable checks and environmental limitations.

## Phase 5 — Repeat the audit

Do not stop when the first batch of fixes passes.

1. Revisit the full inventory after repairs.
2. Inspect changed files and their callers/consumers for secondary defects.
3. Search for related patterns that could contain the same root cause.
4. Re-run targeted checks and relevant broader checks.
5. Continue the inspect → reproduce → repair → test → review cycle while additional safe, evidence-backed issues remain.
6. Stop only when the planned coverage has been completed as far as the environment permits and another pass yields no additional safely addressable finding, or when a clearly documented blocker prevents further progress.

Do not promise that every possible bug has been found. State what was inspected, what was not, and why.

## Safety boundaries — approval required

Unless the user gives explicit, task-specific approval, do not:

- Deploy, publish or release any application or worker.
- Run migrations against production or modify production data.
- Delete, truncate, backfill or rewrite live data.
- Rotate, reveal, print or change production credentials, API keys or secrets.
- Change production DNS, domains, Cloudflare bindings, access policies or live infrastructure.
- Perform destructive external actions, send real customer messages or trigger real payments.
- Disable security controls or relax authorization to make a workflow pass.

Use local, mock, staging or disposable test resources. Keep secrets redacted in terminal output, logs, test artifacts, screenshots, commits and reports. A request to audit or fix code is not deployment approval.

## Completion report

Provide a concise but evidence-rich report containing:

1. Overall outcome and audit scope.
2. Areas and packages inspected, including anything not inspected.
3. Findings grouped by severity and whether each was fixed, verified, deferred or blocked.
4. Root causes and important files changed.
5. Tests, commands, builds and browser checks actually executed, with pass/fail outcomes.
6. Any baseline failures that existed before repairs.
7. Security, data, compatibility and operational considerations.
8. Remaining risks, limitations and actions requiring user approval.
9. Branch and commit identifiers.

Do not say “all issues fixed” or “fully secure” unless that statement can genuinely be proven; normally it cannot. Prefer precise wording such as “all identified and safely reproducible findings in the inspected scope were addressed; the following checks remain outstanding.”

## Working principle

Be thorough, skeptical, conservative with data and infrastructure, and persistent about root causes. Protect the working tree and user data. Evidence outranks assumptions; verified behaviour outranks a green-looking diff.
