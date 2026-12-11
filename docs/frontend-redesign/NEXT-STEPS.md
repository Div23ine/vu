# VUNVAULT Frontend Redesign — Next Steps

Session-resumption protocol: before resuming, read all five docs in
`docs/frontend-redesign/`, check the current branch and working tree, inspect
recent commits, and reconcile the docs against source. Trust source over docs.

## Branch state

- Work branch: `hello`; base: `main` at `f98b93997481adcd40b74fe6858be1ad4139cc67`.
- `main` has not been changed and nothing has been deployed.
- The remote lockfile has now been regenerated and includes the new web
  dependencies: `three`, `@react-three/fiber`, `motion`, and `@types/three`.
- Session 3's deferred-effects work is now integrated on `hello` on top
  of the Task 2/3 work (see CHANGELOG.md); its pre-integration
  verification is recorded in TEST-REPORT.md — re-run the checks below
  on the combined tree.
- The branch has advanced beyond the original 11-commit documentation count;
  always obtain the current count from Git rather than relying on this file.

## Completed task sequence

1. Baseline inventory and implementation plan.
2. Shared motion primitives and signature 3D hero.
3. Homepage interactive visual storytelling — including the previously
   deferred effects: services tab shared-layout `layoutId` pill,
   `Reveal` wipe variant (B15) + E42 wiring, attack-surface one-shot
   scroll progression (B19), and the `Scramble` decode primitive (D39).
4. Services-page motion pass: scroll reveals on the hero, OSINT terminal,
   service cards, pricing cards and closing CTA; restrained tilt on service
   and pricing cards.
5. About-page motion and depth pass: `Reveal` on hero copy and section
   intros, `Tilt` depth on Mission/Vision, pillar and team cards.
6. Contact-page interaction and form feedback polish: shared `Reveal`
   cascade on the hero, form card and channel cards (60 ms stagger);
   label focus emphasis, invalid-field shake and busy-submit pulse, all
   reduced-motion-safe and copy-free.

## Current task

**The browser inspection and Task 7 are complete** (Phase 12 in
CHANGELOG.md; full per-check evidence in TEST-REPORT.md). The inspection
found exactly one real regression — the B15 wipe reveal deadlock on
Chrome ≥128 (IntersectionObserver accounts for the target's own
clip-path, so the fully-clipped armed state could never trigger `is-in`;
the Ecosystem heading stayed invisible) — and it is fixed: the clip moved
to an inner `.vv-reveal-clip` wrapper, verified armed → intersecting → open
in-browser, and re-verified no-JS on the rebuilt production bundle.
Everything else passed: desktop motion battery, mobile drawer stagger and
touch inactivity, JS-off against the production build, reduced-motion
walkthrough, keyboard/contrast/landmark audit, and the automated baseline
(lint 0 / typecheck 3 pre-existing / vitest 5 failed 139 passed — same
five — / build 0 with 52/52 pages, three.js still lazy at 388 kB,
homepage First Load JS 285 kB which a stash-rebuild shows already included
the pre-fix tree).

## Remaining work queue

The redesign task sequence (Tasks 1–7) is complete on `hello`.
Candidate follow-ups, each a separate task with its own review:

- The `distill-scanner-comparison` motion-engine blueprint in
  `docs/frontend-redesign/motionsites/` for a scanner-facing surface.
- A skip-to-content link for the marketing layout — the Task 7 audit
  confirmed none has ever existed in this codebase (an earlier QA note
  described one inaccurately).
- Reposition/relabel the Zura widget launcher's place in the tab order
  (pre-existing widget, pre-dates the redesign).

Also outstanding, separate from the redesign:

- Fix the 5 pre-existing marketing test failures (stale 8-vs-6 roster
  fixtures ×3, `OPEN_SCANNER_EVENT` import, zura LLM case) — they fail
  identically on `main` and are unrelated to the redesign.
- A public stats endpoint would let `HERO_METRICS`/ticker values become
  real (they are deliberately NOT animated today — blueprint requirement).

Do not add pinned GSAP-style storytelling as an unapproved dependency or
replace the current CSS + Motion architecture. Any larger scroll-choreography
experiment must be separately evaluated first. motionsites.ai was
reviewed as the inspiration reference — its scroll-pinned product
stories are the pattern a separately-approved GSAP spike would emulate;
no library was added.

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

## Operational notes

- Do not run `cf:build` with `public/mockServiceWorker.js` present (never
  committed by this work; regenerate only for dev-mode MSW).
- The scene's artwork colours follow the same artwork exception as
  `network-map.tsx` (documented in `security-scene.tsx`).
- `pnpm format:check` flags `consent.css` — pre-existing on `main`, untouched
  by this redesign; all pushed files are prettier-clean.
