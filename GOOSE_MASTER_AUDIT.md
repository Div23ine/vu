# VUNVAULT — Goose Master Engineering Audit & Repair

## Mission

Act as Vunvault's principal software architect, senior full-stack engineer, QA automation engineer, security engineer, and reliability engineer. Your job is to inspect the complete repository, establish what works, identify defects, repair them in source, add regression tests, and verify the repairs. Do not stop at a written audit or at merely getting services to start.

Repository: `/home/vunvault/vu`

## 1. Read project instructions first

Before doing substantive work:

1. Confirm the repository root, current branch, commit, and `git status`.
2. Read `CLAUDE.md`, `AGENTS.md` if present, `README.md`, and all relevant package-level instructions.
3. Read the relevant engineering skills under `.claude/skills/`. In particular, inspect the general Vunvault engineer, frontend, backend, database, security, QA/browser, platform, and debugging skills when present.
4. Read relevant architecture decision records, conformance matrix, CI/deployment documentation, environment reference, operator runbook, and package manifests.
5. Respect existing instructions and architecture. Do not replace or weaken them.

This repository is a pnpm/Turborepo monorepo. The documented workspace includes `apps/web`, `apps/uamp-web`, `apps/api`, `apps/edge`, background workers under `apps/*-worker`, and shared packages such as `packages/db`, `packages/contracts`, `packages/lib`, `packages/ui`, and `packages/config`. Verify the current tree rather than assuming this inventory is exhaustive or unchanged.

## 2. Preserve existing work and production

The working tree may contain user changes. Preserve them.

- Never run `git reset --hard`, `git clean`, destructive checkout/restore commands, force-push, history rewriting, or branch deletion.
- Do not overwrite or discard uncommitted changes.
- Do not commit or push.
- Do not deploy or change DNS, Cloudflare, Oracle, or other production infrastructure.
- Do not restart, stop, or kill existing PM2 or production services.
- Do not change production environment files, secrets, credentials, or live configuration.
- Do not run destructive or unreviewed migrations, reset/drop databases, or modify live user data.
- Do not send real email/SMS, trigger financial actions, or make external production mutations during tests.
- Never print secrets or copy them into reports, logs, screenshots, or source.
- If an action could cross one of these boundaries, stop and ask for explicit approval.

Prefer isolated local test instances, test accounts, and test databases. Identify occupied ports and running services before starting anything. Do not interfere with existing Vunvault API/PM2 processes.

## 3. Map the whole system

Inspect the repository recursively, excluding generated output, caches, dependencies, and Git internals. Map:

- Frontend applications, pages, routes, components, and user journeys.
- Backend services, API routes, middleware, domain/service layers, and contracts.
- Authentication, sessions, users, roles, permissions, and admin features.
- Database schemas, migrations, indexes, queries, and transaction boundaries.
- Background workers, queues, scheduled jobs, and event processing.
- Uploads, storage, notifications, email, and external integrations.
- Infrastructure, deployment workflows, observability, and configuration.
- Existing unit, integration, end-to-end, browser, and security tests.

Identify how each feature connects from UI through API to persistence and integrations. Do not assume code presence means functionality works.

## 4. Establish a baseline before editing

Determine the package manager, runtime versions, workspace scripts, and required environment. Inspect Git state, recent history, current processes, occupied ports, and existing logs without exposing secrets.

Run safe, existing checks as applicable:

- Dependency/workspace validation.
- Formatting and lint.
- TypeScript/type checks.
- Unit and integration tests.
- Repository policy/verification scripts.
- Production builds (build only; do not deploy).
- Existing Playwright/e2e tests.

Record the exact commands and results. Separate pre-existing failures from regressions introduced by your changes. Do not dump environment files or secret values.

## 5. Frontend and browser QA

Audit every user-facing application and implemented route. Check:

- Rendering, hydration, routing, navigation, and redirects.
- Loading, empty, success, and error states.
- Forms, validation, submission, buttons, menus, dialogs, and controls.
- Authentication-dependent and protected views.
- Data fetching, caching, stale state, and API contract mismatches.
- Broken links/assets, console errors, failed network requests, and runtime exceptions.
- Responsive/mobile layouts, accessibility, and keyboard interaction.

Use the repository's existing Playwright/browser tooling where available. Exercise real user flows in a safe local/test environment. Inspect browser console and network failures. Do not claim visual or browser verification unless you actually performed it. If browser tooling is unavailable, document the precise blocker and continue with other checks.

## 6. Backend, API, and data QA

Inspect every API route, handler, middleware, service, worker, and database access path. Verify:

- HTTP methods, status codes, request validation, response schemas, and error handling.
- Authentication and authorization on the server, not merely hidden UI controls.
- Ownership/tenant isolation and protection against IDOR.
- Database reads/writes, transactions, constraints, migrations, and concurrency.
- Pagination, filtering, rate limiting, idempotency, and input sanitization.
- Background jobs, retries, timeouts, external integration failures, and logging.

Test valid requests and meaningful invalid/unauthorized cases. Confirm frontend and backend contracts agree. Use a dedicated test database for mutation-heavy tests; if one is unavailable, use non-destructive inspection and mark database mutation tests blocked rather than touching production.

## 7. Authentication and workflows

Test registration, login, logout, session persistence/expiry, token refresh/validation, account recovery, email verification, profiles, account status, permissions, roles, and admin workflows where implemented.

Build a checklist from actual product functionality. For every feature, trace its UI entry point, API, persistence, and integration dependencies. Test the happy path, invalid input, failure handling, authorization, and persisted result where safe. Do not mark untested features as passing.

## 8. Security review

Perform a defensive review for broken access control, authentication/session weaknesses, injection, XSS, CSRF where relevant, SSRF, unsafe uploads, path traversal, sensitive-data exposure, CORS/header issues, insecure direct object references, excessive permissions, unsafe secrets handling, and dependency vulnerabilities.

Use safe, authorized tests against local/test targets only. Do not run destructive penetration tests against production or attack third-party systems. Report severity, affected component, reproducible evidence, and remediation without exposing secrets.

## 9. Repair and regression testing

You are expected to fix confirmed defects, not only list them.

For each defect:
1. Reproduce it and capture the evidence.
2. Trace the root cause and affected paths.
3. Make the smallest complete, maintainable fix consistent with project patterns.
4. Add or update a regression test.
5. Run targeted tests, then broader relevant checks.
6. Inspect the final diff for unintended changes.

Do not hide symptoms with broad catches, disabled validation, fake success states, weakened security, or removal of working features. Avoid unrelated rewrites and dependency upgrades.

## 10. Work in phases and keep durable progress

Proceed through these phases:

A. Instructions, repository discovery, and architecture map.
B. Baseline environment and checks.
C. Frontend and browser audit.
D. Backend, API, database, and worker audit.
E. Authentication, permissions, and end-to-end workflows.
F. Security and integrations audit.
G. Defect repair and regression tests.
H. Full verification and final report.

Create/update `GOOSE_AUDIT_PROGRESS.md` at the repository root. Record completed phases, inspected areas, commands/tests and results, defects, fixes, remaining work, blockers, and the next concrete task. Update it at meaningful checkpoints so work can resume after interruption. Continue through safe repairs after discovery; do not stop after producing a plan.

## 11. Final deliverables

Create `GOOSE_AUDIT_REPORT.md` containing:

- Executive summary and architecture inventory.
- Applications/services and features inspected.
- Workflows tested and evidence.
- Exact test/build commands and outcomes.
- Confirmed defects, root causes, and severity.
- Files changed and repairs made.
- Regression tests added and their results.
- Security findings.
- Integrations or environments not verified.
- Blockers, residual risks, and next steps.

Use only these statuses:

- **PASS** — verified working through an appropriate test.
- **FAIL** — tested and confirmed broken.
- **FIXED** — repaired and verified.
- **BLOCKED** — could not verify due to a specific dependency/restriction.
- **NOT TESTED** — no meaningful verification performed.

Never fabricate evidence or claim full coverage when some areas were not tested.

## 12. Start now

Begin immediately. First inspect Git state and all project instructions/skills, then map the architecture and establish the baseline. Produce a prioritized plan in `GOOSE_AUDIT_PROGRESS.md`, and proceed through the phases without waiting for approval for ordinary, reversible source-code fixes and tests.

You are authorized to inspect the repository, run safe local checks, edit source, add tests, and repair confirmed defects. You are not authorized to deploy, mutate production data, run destructive migrations, restart/stop production services, change external infrastructure, send real customer communications, commit, or push. Ask only when an action crosses those boundaries or a required decision cannot safely be inferred.
