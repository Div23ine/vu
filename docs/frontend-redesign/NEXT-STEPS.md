# VUNVAULT Frontend Redesign — Next Steps

Session-resumption protocol: before resuming, read all five docs in
`docs/frontend-redesign/`, check the current branch and working tree, inspect
recent commits, and reconcile the docs against source. Trust source over docs.

## Branch state

- Work branch: `hello`; base: `main` at `f98b93997481adcd40b74fe6858be1ad4139cc67`.
- `main` has not been changed and nothing has been deployed.
- The remote lockfile has now been regenerated and includes the new web
  dependencies: `three`, `@react-three/fiber`, `motion`, and `@types/three`.
- The branch has advanced beyond the original 11-commit documentation count;
  always obtain the current count from Git rather than relying on this file.

## Completed task sequence

1. Baseline inventory and implementation plan.
2. Shared motion primitives and signature 3D hero.
3. Homepage interactive visual storytelling.
4. Services-page motion pass: scroll reveals on the hero, OSINT terminal,
   service cards, pricing cards and closing CTA; restrained tilt on service
   and pricing cards.

## Current task

**Task 2 implementation is committed remotely; verification is pending.**

From the repository root on Ubuntu, run:

```bash
git switch hello
git pull origin hello
corepack pnpm@12.11.2 install --frozen-lockfile
corepack pnpm@12.11.2 --filter web lint
corepack pnpm@12.11.2 --filter web typecheck
corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
```

Then start the web app and inspect `/services` at desktop and mobile widths.
Check that reveal content remains visible with JavaScript disabled and with
`prefers-reduced-motion: reduce`; confirm card tilt is inactive on touch and
under reduced motion. Report exact command output; do not label a check passed
unless it was run.

If any check fails, fix only the failure introduced by Task 2, compare against
the documented baseline, and rerun the affected check. Do not conceal existing
baseline failures.

## Remaining work queue

After Task 2 verification, continue one focused task at a time:

- Task 3: About page motion and visual hierarchy.
- Task 4: Contact page interaction and form feedback polish.
- Task 5: Pricing page visual hierarchy and transitions (preserve live API/FX
  data and checkout behavior).
- Task 6: Header, footer, and cross-page continuity.
- Task 7: final accessibility, responsive, performance, and regression audit.

Do not add pinned GSAP-style storytelling as an unapproved dependency or
replace the current CSS + Motion architecture. Any larger scroll-choreography
experiment must be separately evaluated first.

## Non-negotiable boundaries

- Stay on `hello`; do not merge to `main`, deploy, or change production
  infrastructure.
- Frontend only. Do not change API, database, authentication, billing,
  payment providers, scan engines, workers, environment variables, or
  deployment configuration.
- Preserve VUNVAULT branding, logo, existing people/photos/names/roles,
  copy contracts, route behavior, real API data flows, and accessibility.
- Never represent fixture metrics, demo telemetry, or simulated CLI output as
  live security data.
