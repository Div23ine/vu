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


## Mandatory end-to-end test mandate

This is not a code-reading-only audit. The mission is to establish, with executable evidence, whether the product's actual features work. Static inspection and a successful build are necessary but never sufficient.

### Build a complete feature and component inventory

Before testing, enumerate:

- Every app and deployable service, route/page, protected route and important navigation path.
- Every user-facing feature and journey, including forms, buttons, menus, dialogs, tabs, filters, search, uploads/downloads, authentication, consent/permission prompts, account/profile flows and admin actions that actually exist.
- Every reusable interactive component and shared package with meaningful behaviour.
- Every API route/HTTP method, auth mode, request schema, response contract and error path.
- Every worker, queue consumer, scheduled task, webhook and integration.
- Every important state transition: loading, empty, success, validation failure, permission denied, timeout, retry, offline/dependency failure and persisted-after-refresh state.

Derive this inventory from source, route registries, API schemas/OpenAPI, navigation, contracts, tests and docs. Do not invent absent features. Maintain a test matrix mapping each item to its test method, environment, result and evidence. Test each distinct component/flow, not merely one representative page, unless a clearly documented shared implementation makes the coverage equivalent.

### Required execution layers

Use all applicable layers and record exact commands/results:

1. Static: type checks, lint, formatting, dependency/policy checks, secret scanning if configured, and targeted code review.
2. Unit: functions, hooks, utilities, validators, reducers, services and component logic.
3. Integration: API handlers, database repositories, auth/authorization, queue handlers, storage and external-service adapters using isolated fixtures/mocks or test services.
4. API contract: exercise every registered route and method with valid, invalid, unauthenticated, unauthorized, cross-tenant, missing-resource, duplicate/replayed and dependency-failure cases as applicable. Verify status codes, response bodies and side effects.
5. Build: build every app, package and worker using the repository's actual scripts and supported environments. Do not stop at the root build if workspace apps have separate builds.
6. Browser E2E: launch each relevant frontend and its required local/test dependencies; use Playwright or the existing browser automation. Navigate the real UI and interact with every inventoried user-facing feature/component. Verify server-confirmed outcomes and persistence after refresh, not just clicks or visual appearance.
7. Runtime/operations: inspect service health, startup/build output and relevant redacted logs where access is available and authorized. Exercise worker execution and failure/retry behaviour in test mode.
8. Regression: rerun focused tests after each fix, then the full relevant suite and all previously failing cases after repairs.

If a test layer cannot run, state exactly why, which features it leaves unverified, and what access/dependency is missing. Do not silently substitute static inspection for runtime testing.

### Browser access and real interaction

- Use the browser automation capability actually available in the Claude Code environment (prefer the repository's Playwright setup). Confirm which browser/tool is installed and can be launched; do not merely say browser testing is possible.
- Start local frontend and backend processes when needed, wait for health/readiness, then test the actual integrated application.
- Test desktop and mobile-sized viewports, keyboard navigation, focus, validation, loading, error, success, disabled and permission states.
- For every interactive control, verify the expected action, resulting UI, network/API call where relevant, server response and persisted state.
- Inspect console/page errors, failed requests, unexpected redirects, CORS/cookie/session behaviour, response codes and screenshots. Investigate each relevant failure.
- Specifically test consent and permission workflows end-to-end: prompt visibility, accept/deny/revoke where supported, persistence, callback/event delivery, backend receipt, retry/failure handling and behaviour after reload or a fresh session. For device-specific claims (including iPhone/iOS), use a real device/browser if available; otherwise use appropriate emulation as a limited check and clearly state that it does not prove behaviour on a physical iPhone.
- Never mark a button, feature or component as working just because it renders or can be clicked. Confirm the expected observable outcome.

### Backend and server diagnostics

- Inspect backend architecture, start scripts, process manager configuration, health endpoints, build scripts and deployment topology before acting.
- If authorized server/SSH or connected runtime access is genuinely available, inspect service status, resource/health information and relevant application logs. Search logs for startup failures, exceptions, rejected requests, timeouts, database/Redis connectivity, worker failures and integration errors. Redact tokens, passwords, cookies, personal data and connection strings; never dump whole environment files.
- Inspect source and configuration to determine how the API is built and launched. Run the correct API build and tests locally or in an isolated test environment. Confirm startup and health checks there.
- If the API runs on the same host as another service, identify process names, ports, directories and ownership before running commands. Do not kill, restart, overwrite or rebuild a live production process as part of a test.
- Never change the existing production `.env` or reuse production credentials/data for local testing. Prefer a dedicated `.env.test`, temporary environment variables, local services, mocks or a disposable test database. If an environment override is necessary, create a clearly isolated file from documented variable names, keep all secret values out of output, and verify that database, Redis, storage and third-party endpoints point only to test resources before starting the process.
- Do not copy production database URLs or credentials into local test files. Do not run migrations, seeders, destructive tests or write operations against production.
- Read only the specific log ranges needed, redact sensitive content immediately, and never commit logs or environment files.
- If only production server access exists, limit work to approved read-only diagnostics. Report which tests still require a safe staging/local environment.

### Coverage and completion threshold

A feature matrix must show each inventoried feature/component/API route and its status: passed, failed, blocked, not applicable or not tested, with a short evidence reference. The final report must distinguish:

- Code inspected from code executed.
- Component/unit tests from full user-journey E2E tests.
- Local/test environment results from staging or production observations.
- Simulated iOS/browser checks from physical-device checks.
- A successful build from a working deployed/runtime feature.

Continue fixing and rerunning tests until all safely testable inventory items pass or have a documented, evidence-backed blocker. Do not call the work complete while known failures remain untriaged. Never claim literally every possible behaviour was tested; state the exact coverage achieved and residual gaps.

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


## Five-hour production test authorization

For this audit, the user has authorized controlled interaction with live production for a maximum of five hours from mission start. At the start, record the start and hard-stop times in Africa/Lagos time. At the deadline, immediately stop all production browser/API/SSH/log activity, close production sessions, terminate only audit-owned processes/tunnels, and do not continue production work in the background. Continue local-only work if useful.

Use only the user's designated existing test account. The user may provide credentials through a secure local prompt or approved secret mechanism; never place passwords, OTPs, cookies, tokens or recovery codes in repository files, commits, logs or reports. Do not create accounts or change roles without separate permission. If required access is missing, ask for it and continue independent work.

Test realistic human journeys in the actual production UI: normal navigation, forms and corrections, validation, back/forward, refresh, login/logout, mobile and keyboard behaviour, interrupted/retried flows, and relevant double-click/repeated-submit cases. Verify requests, server responses and persisted outcomes. Use human-scale pacing; no load/stress tests, high-rate automation, broad crawling or uncontrolled loops. Keep production writes confined to the test account and clearly test-owned records; clean up only those records when safe. Never use real customer accounts/data.

Narrow, read-only health checks and redacted logs are allowed. Never dump environment files, secrets, customer data or unfiltered logs. This authorization does not permit deployment/release, production migrations, DNS/infrastructure changes, credential changes, destructive actions, customer data changes, payments/refunds/transfers or real customer communications. Stop before any such action unless separately approved. If an action cannot be proven safe and confined to the test account, do not execute it.

The five-hour limit is a hard cutoff. Do not begin a production test that cannot be safely stopped before the deadline. Report the exact cutoff, completed coverage and remaining blockers.

## Autonomous execution — no unnecessary pauses

The user wants this mission carried through to completion, not a plan, a partial audit, or a sequence of approval requests for routine engineering decisions.

- Begin the work immediately. Do not wait for the user to approve ordinary read-only inspection, safe test execution, routine code fixes, regression tests, or documentation updates that are within this mission's scope.
- Work continuously and independently through the inventory. Do not stop after the first error, first successful build, first set of fixes, or a progress update. After each issue, repair it where safe, rerun the relevant tests, update the coverage matrix, and move to the next item.
- Do not ask the user to choose between routine technical approaches. Use repository conventions and the least risky complete solution; document the choice.
- If a credential or test-account login is needed, request it once through a secure interactive mechanism. While waiting, continue all independent repository inspection, local tests, builds, code fixes, and test preparation. Never fabricate credentials or bypass authentication.
- If a tool, browser, service, network connection, or dependency fails, diagnose and retry reasonably; then continue with independent work and record the precise blocked checks. Do not repeatedly retry an unchanged failure indefinitely.
- Keep durable progress notes and the feature/test matrix in the working tree or task report so the mission can resume after a terminal/session interruption without repeating completed work. Do not store secrets in progress notes.
- Use bounded batches and checkpoints so long-running commands do not silently stall. Monitor child processes, capture exit codes, and clean up only processes started by this audit.
- Do not finish merely because the allotted production window ends. At the five-hour cutoff, stop production access exactly as required, then continue uninterrupted with local-only analysis, repairs, builds, tests, documentation and reporting until the non-production work is complete or a genuine blocker remains.
- The five-hour production cutoff is not permission to stop the entire mission early, and it is not permission to extend production access. Never continue production requests in the background after the deadline.
- Pause and ask the user only when a genuine external decision or authorization is required: missing test-account credentials, an action outside the granted scope, an irreversible/destructive operation, or a material ambiguity that cannot be resolved safely from repository evidence. Continue all unrelated safe work while waiting.
- If the Claude Code session is about to hit a context, runtime, or tool limit, save a precise handoff: current phase, completed items, changed files, tests/results, running processes, blockers, and next exact actions. Do not claim the mission is complete. Resume from that handoff when execution can continue.

The mission is complete only when the planned audit and repair passes have been carried through as far as the available environment allows, all known failures are fixed or explicitly dispositioned, relevant regression tests have been rerun, and a factual coverage report is ready.