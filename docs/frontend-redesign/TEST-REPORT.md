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

## Session 3 — lockfile + deferred effects verification

(The lockfile regenerated in Session 3 was verified byte-identical to
the remote's own sync in `3b4053b`. The checks below ran on the
Session 3 tree — before the Task 2/3 remote edits were integrated —
so they do not verify the combined tree; re-run the suite after
integration.)

### Lockfile (the previously deferred artefact)

```
corepack pnpm@12.11.2 install --lockfile-only
# → Lockfile passes supply-chain policies (1339 entries)
corepack pnpm@12.11.2 install --frozen-lockfile
# → Done — frozen install passes against the regenerated lockfile
```

Additive-safety analysis (YAML diff of `git show HEAD:pnpm-lock.yaml` vs the
new file, scripted): `apps/web` importer gains exactly
three/@react-three/fiber/motion + @types/three; every other importer is
byte-identical except the removal of the stale `apps/recon` importer — recon
was deleted on main in f98b939 but main's lockfile was never regenerated, so
pnpm 12.11.2 correctly pruned it and its 37-entry transitive tree
(fastify/openid-client/kubernetes-client/bare-* etc.). `zustand` keeps version
5.0.16 and specifier; only its resolved peer-suffix variant gains
`use-sync-external-store` (pulled by R3F's internal zustand). pnpm 12
self-records its `@pnpm/exe.*` platform binaries — expected for the
self-managed lockfile format.

### Checks after the new effects (same commands as Phase 6)

```
corepack pnpm@12.11.2 --filter web typecheck
# → 3 errors — identical to the pre-redesign baseline (retired-scanner fallout)

corepack pnpm@12.11.2 --filter web lint
# → exit 0, zero errors/warnings (full app)

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical to baseline (the same 5 pre-existing failures)

NEXT_PUBLIC_API_URL=… NEXT_PUBLIC_SITE_URL=… pnpm --filter web build
# → exit 0; three.js still isolated in the lazy 388 kB chunk, not in the
#   shared first-load set; 52/52 pages generated

prettier --check <all 8 changed files>
# → all clean (one auto-fix applied to reveal.tsx)
```

### Browser QA of the new effects (dev server, Chrome 158)

- `/` — zero page errors. Attack Surface: on scroll into view the radar
  progressed 01→02→03 on schedule (`data-step` 0→1→2, `aria-pressed`
  followed); a manual click took over and held (`data-step` stayed at the
  clicked step 3s later — pending timers cancelled); the `Scramble` label
  settled to the exact constant `ILLUSTRATIVE RECONNAISSANCE VIEW`.
- Ecosystem heading wrapper: `vv-reveal vv-reveal--wipe` armed with an active
  clip-path; Segments heading wrapper: `vv-reveal is-in`.
- `/services` — zero page errors. Tab pill: present on the active tab with
  `--brand-tint` fill, exactly 4 buttons, `aria-current` intact; clicking
  `Core Services` moved the pill to it and a mid-flight sample read
  `matrix(1.0687, 0, 0, 1, 31.8716, 0)` — the spring morph in motion, not a
  teleport.
- Consent banner POST fails in the sandbox (no Fastify API — documented
  limitation, unchanged); `mockServiceWorker.js` was never generated.

## Task 5 — Pricing-page visual hierarchy and transitions (automated)

Tree: Session 3 effects + Tasks 2/3/4 + Task 5, `hello` @ this commit.

```
corepack pnpm@12.11.2 install --frozen-lockfile
# → Done, workspace up to date

corepack pnpm@12.11.2 --filter web lint
# → exit 0, zero errors/warnings

corepack pnpm@12.11.2 --filter web typecheck
# → the same 3 pre-existing errors (portal-chrome showUamp, chrome.test
#   OPEN_SCANNER_EVENT, coming-soon scanner/page import); nothing new

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical to baseline; pricing/pricing.test.tsx 4/4 green on the new
#   markup (jsdom never arms Reveal/Tilt; layoutId pill renders inertly)

NEXT_PUBLIC_API_URL=http://localhost:8080 NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
  corepack pnpm@12.11.2 --filter web build
# → exit 0; ✓ Compiled successfully; ✓ Generating static pages (52/52)

prettier --check on the 3 changed/added files
# → unchanged (already clean)
```

Note: the sandbox was recycled between sessions, so the first build attempt
failed with "Invalid public environment configuration" — the required public
build vars live in the building shell, not in the repo. Setting them (as CI
does) restored the exact baseline build; this is an environment requirement,
not a regression.

Desktop/mobile browser inspection of `/pricing` (pill slide, price
crossfade, card hover, aurora layering, JS-off, reduced motion) is still
pending and is deliberately not claimed here.

## Task 6 — Header, footer, and cross-page continuity (automated)

Tree: Session 3 effects + Tasks 2/3/4/5 + Task 6, `hello` @ this commit.

```
corepack pnpm@12.11.2 install --frozen-lockfile
# → Done in 93ms (lockfile up to date, resolution skipped)

corepack pnpm@12.11.2 --filter web lint
# → exit 0, zero errors/warnings

corepack pnpm@12.11.2 --filter web typecheck
# → the same 3 pre-existing errors (portal-chrome showUamp, chrome.test
#   OPEN_SCANNER_EVENT export, coming-soon scanner/page import); nothing new

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical to baseline. The five: page.test roster fixture,
#   chrome.test "dispatches undefined from Free Security Scan" (the
#   pre-existing OPEN_SCANNER_EVENT import — the file's other tests, i.e.
#   the SiteHeader aria-current/drawer-contract/footer-variant suites,
#   run and pass on the new layoutId pill + Reveal markup), about-b
#   roster, home-end roster, zura LLM case. pricing.test.tsx 4/4 green.

NEXT_PUBLIC_API_URL=http://localhost:8080 NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
  corepack pnpm@12.11.2 --filter web build
# → exit 0; ✓ Compiled successfully in 36.4s; Generating static pages
#   (52/52). The "[sitemap] content API unreachable" warning is the
#   sandbox having no API to fetch — environmental, unchanged.

prettier --write on site-footer.tsx / site-header.tsx / chrome.css
# → site-footer.tsx reformatted; header and css already clean
```

Note: `chrome.test.tsx`'s header and drawer suites now execute against the
new `layoutId` pill markup and pass; the footer variant/heading/link-mapping
suites pass against the `Reveal`-wrapped columns. The file's single failing
test is the pre-existing `OPEN_SCANNER_EVENT` import issue, unchanged from
`main`.

Desktop/mobile browser inspection of the header pill slide, drawer stagger,
footer cascade (plus JS-off and reduced motion) is still pending and is
deliberately not claimed here.

## Phase 12 — Cross-browser inspection (desktop, mobile, JS-off, reduced motion)

Tree: `hello` @ c965715 + the B15 wipe fix below, dev server (Turbopack,
`NEXT_PUBLIC_API_MOCKING=enabled`, MSW worker regenerated for dev only and
deleted before every build), production build served via `next start -p 3100`,
Playwright Chromium 158 / agent-browser Chrome 158. A tiny throwaway stub on
port 8080 served `/api/v1/plans`, `/api/v1/fx-rates` (schema-valid) and 204
for `POST /api/v1/consent` so the pricing island and the consent flow could be
exercised end-to-end; it is a QA harness outside the repo and was never
committed. `public/mockServiceWorker.js` was regenerated for the dev session
and deleted before each build (the `next build` guard enforces this).

### Finding (real regression, fixed): B15 wipe reveal deadlock on Chrome ≥128

The homepage Ecosystem heading (`Reveal variant="wipe"`) never opened: with
JS on, an on-screen element reported `intersectionRatio: 0` from its own
IntersectionObserver (verified with a hand-rolled observer in the page).
Chrome ≥128 shrinks the intersection rect by the target's own `clip-path`,
and the armed wipe state is `clip-path: inset(0 100% 0 0)` — zero visible
width — so the 0.15 threshold can never be crossed. The heading was
invisible on every JS-on, non-reduced-motion load. Introduced by the Session 3
effects (B15/E42); the earlier QA only recorded the armed state ("armed with
an active clip-path"), never the open state — exactly the gap the pending
inspection covered.

Fix: the clip now lives on an inner `.vv-reveal-clip` wrapper; the observed
outer element keeps `opacity: 1`, no transform, so its geometry is never
clipped. Verified in-browser: armed inner clip `inset(0px 100% 0px 0px)`,
after scrollIntoView `outerIsIn: true`, inner clip `inset(0px)`, h2 opacity
1, no page errors. No-JS and reduced-motion paths never add the arming
classes, so the new wrapper is inert there (re-verified below).

### Desktop (1440×900, Chrome 158, dev)

- `/`, `/services`, `/about`, `/contact`, `/pricing` — zero page errors each
  (MSW mocks; CSP-blocked `assets.vunvault.test` blog images and the
  csrf/session 401s are the documented sandbox limitations).
- Header pill (Task 6): lands exactly on the active route on `/services`
  (x=881.8 vs link 882) and `/about` (x=774), `aria-current` moves with it;
  slid between items on navigation (`/pricing` correctly renders no pill —
  it is not a nav route).
- Services tab pill: click Pricing → mid-flight `translate(-104.8px, 0px)
scale(1.594, 1)`, settled x=346, `aria-current="true"` moved (spring morph,
  not teleport).
- Reveals fire on scroll on every page (About 24/24 after a full scroll
  pass; the homepage 10/10 excluding the pre-fix wipe). Instant-scroll IO
  skips recover on the next slow scroll (browser IO semantics, not a bug).
- Tilt on fine pointers (CDP `Emulation.setEmulatedMedia` hover/pointer,
  since headless reports `hover: none`): mid-hover `perspective(900px)
rotateX(0.886deg) rotateY(0.869deg)`, spotlight `--vv-mx: 69.8% /
--vv-my: 29.9%`, `::after` opacity 1.
- Contact (Task 4): label focus emphasis confirmed — `.vv-field:focus-within
.zero-day-label` paints brand blue `rgb(30, 123, 224)`.
- Pricing (Task 5): currency pill mid-flight `translate(-55.0px, 0px)
scale(1.044, 1)` USD→KES, settled on KES with `aria-pressed` moved and
  `vv_currency=KES` cookie set; prices crossfade (keyframe `vv-price-in
0.35s`) to correct conversions (299×129.10 → Ksh 38,601; 89,900 → Ksh
  116,061; 2,499×129.10 → Ksh 322,621); card hover lifts `translateY(-3px)`
  with brand border + deeper shadow; aurora (`absolute`, `pointer-events:
none`) paints behind the sticky header (z-50 wins, elementFromPoint returns
  a header child); checkout hrefs untouched (`/checkout?plan=…` ×3).
- Footer: 6/6 column Reveals `is-in` after scroll on two pages; column links
  slide 2 px on hover (`hover:translate-x-0.5` → computed `translate: 2px`,
  `--tw-translate-x: calc(.25rem * .5)`). Note: Tailwind v4 wraps `hover:`
  variants in `@media (hover: hover)`, so this specific check needs a
  hover-capable browser (headless default reports `hover: none` — that is an
  environment property, not a site bug).

### Mobile (iPhone 14 emulation, 390×844, touch)

- Hamburger present, desktop nav hidden, no horizontal overflow on any of the
  five pages; forms/cards/tabs/aurora all present at the mobile width.
- Drawer: opens with `aria-expanded="true"`, items carry the per-item
  transition delays (0.06/0.1/0.14/0.18/0.22/0.26 s) and settle to
  opacity 1 / translateY(0); tapping About Us navigates and the drawer closes
  (route-change close confirmed).
- Tilt never rotates on coarse pointers (dispatched touch pointermove keeps
  the wrapper flat at `perspective(900px)`), spotlight is hover-gated.
- Reveals: About 24/24 fire on a stepped scroll.

### JavaScript disabled (production build, `next start -p 3100`)

- `/about`: zero armed reveals, all headings/body visible (hero h1 + 4 h2s),
  nothing at opacity 0.
- Footer: all 22 links visible immediately, zero hidden.
- `/pricing`: 3 plan cards + 4 currency buttons rendered from the
  prerendered HTML, no fallback copy.
- `/`: the Ecosystem (wipe) heading visible, `clip-path: none`, opacity 1 —
  the new inner wrapper carries no hidden state server-side.
- (Dev-mode JS-off renders an empty shell — dev ships the RSC payload in
  scripts; the no-JS contract is verified against the production build.)

### Reduced motion (`prefers-reduced-motion: reduce`)

- `/about`: nothing arms (0 `.vv-reveal`), all headings visible; tilt stays
  flat on a synthetic pointermove.
- Drawer (390×844): opens with items already at opacity 1, `transition-delay:
0s`, duration `1e-05s` (the global kill-switch) — instant, as designed.
- `/pricing`: price-swap animation `none`, aurora animation `none`; currency
  toggle still swaps instantly to KES with prices converted (MotionConfig
  reducedMotion collapses the spring; the pill lands, prices convert).

## Task 7 — Final a11y / responsive / performance / regression audit

Tree: `hello` @ c965715 + wipe fix. Commands re-run on the combined tree:

```
corepack pnpm@12.11.2 --filter web lint
# → exit 0, zero errors/warnings

corepack pnpm@12.11.2 --filter web typecheck
# → the same 3 pre-existing errors (portal-chrome showUamp,
#   chrome.test OPEN_SCANNER_EVENT, coming-soon.test scanner page) — no change

corepack pnpm@12.11.2 --filter web exec vitest run "src/app/(marketing)"
# → Test Files 5 failed | 20 passed (25) / Tests 5 failed | 139 passed (144)
# → identical five pre-existing failures (page.test roster, chrome.test
#   OPEN_SCANNER_EVENT, about-b roster, home-end roster, zura LLM case);
#   the page.test failure was re-read in full: it is the six-contributor-cards
#   roster fixture, NOT the wipe markup change.

prettier --check reveal.tsx motion.css
# → all clean

NEXT_PUBLIC_API_URL=http://localhost:8080 NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
  corepack pnpm@12.11.2 --filter web build
# → exit 0; ✓ Compiled successfully; ✓ Generating static pages (52/52);
#   the build's mockServiceWorker guard enforced its deletion first.
```

Performance:

- three.js remains isolated in the lazy chunk (`.next/static/chunks/
12311578.*.js` = 388 kB, not referenced by any page HTML; post-idle
  gating unchanged).
- Homepage route 13.4 kB / First Load JS 285 kB. A stash-rebuild WITHOUT
  the wipe fix measures 13.3 kB / 285 kB — the pre-fix tree already carried
  285 kB (Tasks 5/6 grew it from the 284 kB recorded after Session 3); the
  fix itself adds ~0.1 kB page chunk and zero First Load JS.

Accessibility (Playwright, dev):

- Tab order: brand link → nav links (About Us, Services, …) — clean; the
  earlier "Zura first" reading was overlay timing in a racing fresh context
  (re-probed twice: brand first).
- `:focus-visible` ring on nav links: `outline: solid 2px rgb(59, 153, 252)`.
- Landmarks: header + 2 navs + main + footer all present.
- Exactly one h1 per page; heading order h1→h2→h3 intact.
- All 13 homepage images carry alt attributes.
- Contrast (canvas-resolved computed colors): body paragraph 18:1 (on
  paper bg), pressed control 8.56:1, primary CTA 21:1.
- `aria-pressed` (currency/tabs/steps), `aria-current` (nav/tabs),
  `aria-expanded` (hamburger) all in sync with state.
- Escape closes the drawer and unparks `nav-open` from `<body>`.

Pre-existing gaps recorded by the audit, deliberately NOT fixed here (all
pre-date the redesign; verified via `git log -S`):

- No skip-to-content link exists in this codebase (never did — the Phase 6
  QA note that described one was inaccurate). Candidate follow-up.
- The Zura floating widget's launcher joins the tab order before page
  content when it mounts early.
- The CSP-nonce middleware (predates the redesign, `git log -S`) ships
  `script-src 'self' 'nonce-…' 'strict-dynamic'` while `next build` +
  plain `next start` never stamps nonces onto the hydration chunks —
  interactive QA against a self-served production build is impossible
  (scripts blocked). The production target is Cloudflare (`cf:build`),
  which is where that contract is exercised; interactive checks were run
  on the dev server instead.
- The five pre-existing marketing test failures and the 3 typecheck errors
  (unchanged, listed above).
