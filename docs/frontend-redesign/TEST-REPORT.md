# VUNVAULT Frontend Redesign — Test Report

Environment: local clone of `Div23ine/vu`, branch `hello`, pnpm 12.11.2 via corepack,
Node v24.23.0 (no `engine-strict`; repo pins `>=22 <23` — noted, does not block pnpm).

## Baseline (Phase 0, before any modification)

Commands and actual results:

```
corepack pnpm@12.11.2 install --frozen-lockfile
# → Done in 63ms; lockfile up to date; supply-chain policy check passed.

corepack pnpm@12.11.2 --filter web typecheck
# → FAILED (exit 1) — 3 errors, all pre-existing on main (retired-scanner fallout):
#   portal-chrome.test.tsx(55,8) TS2741 showUamp
#   chrome.test.tsx(11,10)       TS2305 OPEN_SCANNER_EVENT
#   coming-soon.test.tsx(9,31)   TS2307 missing portal/scanner/page

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files  5 failed | 20 passed (25)
#   Tests        5 failed | 139 passed (144)
#   Duration     37.53s
#   Failures (all pre-existing on main):
#   1. page.test.tsx        — 6 contributor cards expected, roster is 8
#   2. home-end.test.tsx    — CONTRIBUTORS length 6 vs 8
#   3. about-b.test.tsx     — 6 team cards vs 8 members
#   4. chrome.test.tsx      — OPEN_SCANNER_EVENT no longer exported
#   5. zura-widget.test.tsx — LLM-endpoint case text not found
```

## Phase 1

- `pnpm --filter web typecheck` → 3 errors (= baseline; no new errors).
- Marketing vitest → 5 failed / 139 passed (= baseline).

## Phase 2

- Marketing vitest (hero, page, home-mid focused + full scope) → 5 failed /
  139 passed (= baseline). `hero.test.tsx` fully green — SSR fallback chain
  (SVG map in jsdom) intact.
- Browser verification (Chrome 158, 1440×900, dev server + MSW mocks):
  - `.hero-scene.is-live` mounts; canvas 896×460; SVG fallback correctly
    replaced only when the scene mounts; no page errors.
  - VLM review of screenshots: network-clusters form "clearly visible, bright
    cyan/blue glow with green accents"; topology globe "bright, high-contrast,
    wireframe sphere with orbital rings — STRONG"; shield on hold "a classic
    heraldic shield/badge, instantly readable, brightest element on the page".
    Mid-morph frames read as formation/dissolution (intended).

## Phase 3

- Marketing vitest → 5 failed / 139 passed (= baseline) after fixing a
  duplicate-text regression (`Core-K8s` appearing in both chip and footer)
  by preserving the original spellings (`Core K8s` map/chips vs `Core-K8s`
  footer, as the pre-redesign site itself used).
- Browser screenshots + VLM: attack-surface radar ("renders as described,
  clean"), segment cards (4 cards, clean), node graph (6 labeled nodes,
  chips, footer contract). Noted "blue strip at top edge" = the scroll
  progress bar (intended); "01 highlight" = active step state (intended).
- Mobile 390×844: `scrollWidth - innerWidth = 0` (no horizontal overflow);
  `is-live = false`, SVG map present (3D correctly gated off on small
  viewports).

## Phase 4

- Marketing vitest → baseline. Lint clean. All four public routes render with
  zero console errors.

## Phase 6 — Final

```
corepack pnpm@12.11.2 --filter web lint
# → exit 0, zero errors/warnings (full app)

corepack pnpm@12.11.2 --filter web typecheck
# → 3 errors — identical to the pre-redesign baseline (retired-scanner fallout)

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical to baseline

corepack pnpm@12.11.2 --filter web test   (FULL app suite, run on BOTH branches)
# → hello: Test Files 19 failed | 61 passed (80); Tests 40 failed | 784 passed (824)
# → main: EXACTLY THE SAME 19 files / 40 tests fail
# → diff of failed-file lists between branches: EMPTY — zero regressions introduced

NEXT_PUBLIC_API_URL=… NEXT_PUBLIC_SITE_URL=… pnpm --filter web build
# → exit 0; 52/52 static pages generated; three.js isolated in a lazy 388 kB
#   chunk (loaded post-idle, gated); homepage First Load JS 284 kB.
```

Browser QA (dev server, MSW browser mocks, Chrome 158):

- `/`, `/services`, `/about`, `/contact`, `/pricing` — 0 page errors each.
- /pricing shows its honest "plan catalogue is unreachable" fallback because
  the Fastify API does not run in this sandbox — that state is designed, and
  the pricing data flow is fully covered by `pricing.test.tsx` (stubbed fetch).
- Keyboard: focus rings visible (skip link `outline: solid 2px`, attack-surface
  steps receive `:focus-visible` brand outline on Tab).

### Limitations (honest, not run)

- `pnpm verify` (repo-root gates) and Playwright e2e were not run end-to-end
  (browser binary download was skipped for speed; `verify-no-html` and
  forbidden-stack inspected manually — the change set adds no HTML files and
  no forbidden packages).
- `cf:build` (OpenNext Cloudflare worker) not run — requires Cloudflare
  credentials; mitigated by keeping three.js strictly inside a
  `next/dynamic ssr:false` client leaf.
- `prefers-reduced-motion` could not be emulated with the available browser
  CLI; compliance is enforced by the repo's global kill-switch, per-component
  gates (SceneFrame never mounts, Reveal never arms) and covered by unit
  tests asserting reduced-motion behavior.

## Remote end-to-end verification (final)

The 28 files were synced to the remote `hello` branch through the GitHub API
after sandbox recycles (the 472 kB lockfile was deferred — see Outstanding
issues). To prove the remote state equals the verified local state, a fresh
clone of the remote branch was checked out into a clean sandbox:

```
pnpm --filter web typecheck
# → 3 errors — identical to baseline

pnpm --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical to baseline (the same 5 pre-existing failures)

NEXT_PUBLIC_API_URL=… NEXT_PUBLIC_SITE_URL=… pnpm --filter web build
# → exit 0; 52/52 static pages generated
```

Conclusion: the remote `hello` branch behaves identically to the fully verified
local state. `main` @ f98b939 untouched. Nothing deployed.

## Outstanding issues

- The 3 baseline typecheck errors and the 40 full-suite test failures (incl.
  the 5 marketing ones) are pre-existing on `main`, verified by running the
  full suite on both branches. They test removed scanner features and a stale
  6-vs-8 roster count — recommended follow-up: update those test fixtures
  separately from this redesign.
- `pnpm-lock.yaml` was NOT synced through the GitHub API (472 kB exceeds a
  single-call payload). After checking out `hello`, run
  `corepack pnpm@12.11.2 install` once to regenerate the lockfile, then commit
  it. Until then the branch's lockfile on the remote predates the new
  dependencies.


## Task 2 — Services-page motion pass (verification pending)

The lockfile was subsequently regenerated on `hello`; the web importer now
contains the three runtime dependencies and `@types/three`.

Task 2 adds the shared `Reveal` primitive to the Services hero, OSINT terminal,
service-card grid, pricing-card grid, and final assessment CTA. The existing
`Tilt` primitive is applied to service and pricing cards with a restrained
maximum angle. No service copy, plan data, routes, CLI simulation behavior,
or backend calls were intentionally changed.

**Not yet verified:** lint, typecheck, focused marketing tests, browser
rendering at desktop/mobile sizes, JavaScript-disabled visibility, and
reduced-motion behavior. Phase 6 results above predate Task 2 and must not be
used as evidence that these new changes pass.


## Task 3 — About-page motion and depth pass (verification pending)

The About page now uses the shared `Reveal` primitive for the hero copy and
section introductions. Shared `Tilt` wrappers add restrained depth to the
Mission/Vision, pillar, and team cards, with staggered reveal timing for the
pillar and team collections.

No runtime checks have been executed for Task 3 from the GitHub connector.
Lint, typecheck, marketing tests, desktop/mobile browser rendering, JavaScript-
disabled visibility, and reduced-motion/touch behavior remain to be verified.
Task 2's verification also remains pending; Phase 6 results predate both tasks.
