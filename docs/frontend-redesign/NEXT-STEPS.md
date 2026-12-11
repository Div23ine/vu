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

**Task 5 (Pricing page) and Task 6 (header/footer continuity) are
implemented on `hello`.** Task 6 was built from MotionSites MCP content
pulled over a completed OAuth flow — see
`docs/frontend-redesign/motionsites/README.md` for the full provenance
(the Phase 10 "no MCP session" note is superseded; its public-surface
pattern set is corroborated by the fetched `price-calculator` spec).
Automated verification of the combined tree (Session 3 effects + Tasks
2/3/4/5 + Task 6) passes at the documented baseline: lint exit 0; typecheck
= the 3 pre-existing errors; marketing suite 5 failed / 139 passed (same
five pre-existing failures, `pricing/pricing.test.tsx` 4/4, chrome.test.tsx
failing only on its pre-existing `OPEN_SCANNER_EVENT` import); production
build exit 0, 52/52 pages (with `NEXT_PUBLIC_API_URL`/
`NEXT_PUBLIC_SITE_URL` set in the building shell).
Still pending: the desktop/mobile browser inspection below (including
`/contact`, `/pricing`, the header pill, the drawer stagger and the footer
reveals), and the JS-off and reduced-motion walkthrough
of the About page. Do not label those passed until they are run.

From the repository root on Ubuntu, run:

```bash
git switch hello
git pull origin hello
corepack pnpm@12.11.2 install --frozen-lockfile
corepack pnpm@12.11.2 --filter web lint
corepack pnpm@12.11.2 --filter web typecheck
corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
```

Then inspect `/`, `/services`, `/about`, `/contact` and `/pricing` at desktop
and mobile widths. For About, check that reveals remain visible with JavaScript disabled and with `prefers-reduced-motion: reduce`; confirm tilt is inactive on touch and under reduced motion. For Pricing, check that the currency pill slides between options, prices crossfade on change, cards lift on hover, the aurora stays behind the header, and everything renders with JavaScript disabled and under reduced motion. For the chrome (Task 6), check on at least two pages that the header's active pill lands on the current route and slides between items on navigation, the drawer items stagger in on open (and appear instantly under reduced motion), the footer columns cascade in on scroll (visible immediately with JavaScript disabled), and footer links slide 2 px on hover. Report exact command output; do not label a check passed unless it was run.
If any check fails, isolate whether it was introduced by Task 2, Task 3, the Session 3 effects, Task 4, Task 5 or Task 6, compare against the documented baseline, fix only the new regression, and rerun the affected check. Do not conceal existing baseline failures.

## Remaining work queue

After the browser inspection, continue one focused task at a time:

- Task 7: final accessibility, responsive, performance, and regression audit.
- Candidate follow-up (separate task, needs its own review): the
  `distill-scanner-comparison` motion-engine blueprint in
  `docs/frontend-redesign/motionsites/` for a scanner-facing surface.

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
