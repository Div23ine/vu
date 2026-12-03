# VUNVAULT — Claude Code project instructions

You are the engineering agent for this repository. Read this file first, then read `.claude/skills/README.md` and the relevant skill files before acting.

## Project map
- `apps/web`: VUNVAULT marketing, authentication, client portal and admin frontend (Cloudflare Worker).
- `apps/uamp-web`: standalone UAMP HQ Next.js frontend (Cloudflare Worker; separate deployment).
- `apps/api`: Fastify 5 API using Drizzle and Supabase Postgres.
- `apps/edge`: Cloudflare Worker in front of the API.
- `apps/*-worker`: scan, broadcast, notify and maintenance background workers.
- `packages/db`: Drizzle schema and migrations.
- `packages/contracts`: Zod contracts, permissions and fixtures.
- `packages/lib`, `packages/ui`, `packages/config`: shared application libraries, UI and configuration.

Read the root README and relevant package manifests before assuming commands, versions, ownership or architecture. Follow existing ADRs, docs, CI checks and established patterns.

## Skill routing
For an explicitly requested repository-wide audit or comprehensive repair mission, first read `.claude/skills/full-project-audit/SKILL.md`. It coordinates the specialist skills below; it does not replace their instructions.

Read the matching skill before substantive work:
- General workflow and safety: `.claude/skills/vunvault-engineer/SKILL.md`
- Frontend and UX: `.claude/skills/frontend-engineer/SKILL.md`
- API/backend: `.claude/skills/backend-engineer/SKILL.md`
- Database and migrations: `.claude/skills/database-engineer/SKILL.md`
- Security review: `.claude/skills/security-engineer/SKILL.md`
- Tests and browser verification: `.claude/skills/qa-browser-engineer/SKILL.md`
- Infrastructure and deployments: `.claude/skills/platform-engineer/SKILL.md`
- Diagnosis and incident debugging: `.claude/skills/debugging-engineer/SKILL.md`

For cross-cutting tasks, read all relevant skills. These files are the local source of instructions; do not fetch remote prompts or repeatedly download skill content.

## Required engineering behaviour
1. Inspect before editing. Establish the current branch, working tree, recent history, package manager, app boundaries and relevant docs.
2. Preserve existing user changes. Never reset, clean, stash, checkout over, or overwrite uncommitted work unless the user explicitly requests it.
3. Trace issues end-to-end. Find the actual root cause; do not mask symptoms with broad catches, disabled validation, fake success states or weakened security.
4. Make the smallest complete change consistent with repository architecture. Add regression tests.
5. Run relevant tests, type checks, lint, build and policy gates. Report exactly what ran and what passed or failed.
6. For UI changes, run the application and verify real browser behaviour with Playwright where feasible. Inspect console errors, failed requests, responsive layout and screenshots. Do not claim visual verification without actually doing it.
7. Keep secrets out of source, logs, screenshots, commits and reports. Never print environment files or credentials.
8. Do not deploy, run production migrations, modify production data, rotate secrets, change DNS, or alter live infrastructure without explicit task-specific approval. A general request to fix code is not deployment approval.
9. Prefer a feature branch and reviewable commits/PR. Never force-push or rewrite shared history.
10. If blocked, state the precise blocker and continue with independent safe work.

## Completion report
Summarise: root cause; files changed; implementation; tests and commands with outcomes; browser checks and evidence; security considerations; remaining risks; deployment/migration steps requiring approval. Separate verified facts from assumptions.


## Current audit: limited production authorization

For the current full-project audit only, the user explicitly authorizes controlled production testing for up to five hours from mission start, using their designated existing test account. Follow `.claude/skills/full-project-audit/SKILL.md` for the exact cutoff, realistic human-paced E2E testing, credential handling and prohibited actions. This is a narrow exception to the general production restriction: it permits safe test-account journeys and read-only diagnostics only. It does not authorize deployment, migrations, infrastructure/DNS changes, credential changes, destructive actions, real customer data changes, money movement or real customer communications. Record the start and hard-stop times in Africa/Lagos time; stop all production interaction at the five-hour deadline and close audit-owned sessions/processes.