# VUNVAULT Frontend Redesign — Changelog

All changes on branch `hello` (base: `main` @ `f98b93997481adcd40b74fe6858be1ad4139cc67`).
`main` is never committed to. No production deployment.

## Phase 0 — Safety and baseline

- Created branch `hello` from `main` @ `f98b93997481adcd40b74fe6858be1ad4139cc67`
  (clean tree verified; no unrelated changes).
- Recorded baseline inventory, implementation plan, test baseline, next steps in
  `docs/frontend-redesign/`.
- Baseline recorded: 3 pre-existing typecheck errors + 5 pre-existing marketing
  test failures (all pre-date the redesign; see TEST-REPORT.md).

## Phase 1 — Design system foundation

- Added `three@0.187.0`, `@react-three/fiber@9.8.2`, `motion@15.0.2`,
  `@types/three` (dev) to `apps/web` (smallest practical set; `@react-three/drei`
  and `gsap` rejected — see IMPLEMENTATION-PLAN.md).
- Built reusable primitives in `apps/web/src/components/motion/`: `Reveal`
  (same `vv-reveal`/`is-in` contract as the About page's `useReveal`, with
  stagger), `Magnetic` (spring CTA nudge), `ScrollProgress` (reading bar),
  `Tilt` (≤3° tilt + cursor spotlight), `motion.css` (tokens only).
- Marketing layout: `MotionConfig reducedMotion="user"` (all motion components
  honor the user preference) + `ScrollProgress` mounted.
- Verified: typecheck = 3 pre-existing errors (baseline); marketing suite
  5 failed / 139 passed (baseline).

## Phase 2 — Signature hero

- `components/visuals/security-scene.tsx` — R3F particle architecture morphing
  between three verified-recognisable forms: shield (protection), network
  clusters (discovery — the SVG map's six nodes), topology globe with orbital
  rings (infrastructure). Staggered per-point morphs, GPU shader points,
  link lines, scan ring, ambient glow sprites, grid floor, pointer parallax.
- `components/visuals/scene-frame.tsx` — progressive-enhancement mount:
  server SVG map renders always (SSR, no-JS, jsdom tests, reduced motion,
  <620px viewports, no-WebGL); the scene swaps in on idle only when every
  gate passes; render loop pauses off-screen.
- `hero.tsx`: CSS-only staggered copy entrance (shared `vv-fade-up`), `Magnetic`
  CTA, `SceneFrame` stage. All pinned strings unchanged (hero test green).
- `next/dynamic` keeps three.js in a lazy 388 kB chunk — never in the SSR
  bundle; homepage First Load JS 284 kB.

## Phase 3 — Homepage visual storytelling

- Attack Surface: interactive illustrative reconnaissance radar (steps are
  real `aria-pressed` buttons; enumerate → cross-reference → prioritized map;
  01/02/03 copy verbatim; explicitly illustrative labelling).
- Network Mapping card: static icon box replaced by an interactive node graph
  (`network-graph.tsx`) — 6 example assets, selector chips, link highlighting;
  footer contract `Selected Node: Core-K8s` / `Auto-Discovered` preserved
  byte-for-byte (map/chip labels use the original `Core K8s` spelling).
- Segments cards wrapped in `Tilt` (spotlight + ≤2.5° tilt).
- Q&A: native `<details>` answers now animate height via CSS grid rows (no JS).
- CVE ticker: soft edge fade mask (reduced-motion strip keeps full edges).
- Zero-Day panel: deeper glass/gradient, stat-card hover, feed-row accent
  (class additions only — zero structural/text changes).
- Insights: article thumb zooms 1.03 inside its frame on hover.
- Pricing plans: featured card gets the lit-centre glow ring.
- Reduced-motion companions: all staggered transition-delays zeroed.

## Phase 4 — Remaining public pages

- Header: quiet scroll elevation (`is-scrolled` shadow; one passive listener).
- Contact: feedback banners (`role=alert/status`) rise in once on appearance.
- Services/About/Pricing inspected: already carry authored motion systems
  (IO tabs, CLI simulation, reveal hooks, telemetry rotation, focus states,
  channel hovers) — deliberately left intact per the no-competing-systems rule.
- Pricing/checkout data flow untouched and re-verified by its test suite.

## Phase 5 — Final motion refinement

- Cross-page pass at 1440px: services, about, contact render clean, zero
  console errors, consistent navy/cyan brand language.
- Mobile 390px: zero horizontal overflow; 3D scene correctly disabled (SVG map
  serves the hero); full-page usable.
- Keyboard: focus rings visible on skip link, nav, interactive steps
  (brand outline via `:focus-visible`).

## Phase 6 — QA and optimization

See TEST-REPORT.md for the full evidence. Headlines: production build passes;
lint clean; typecheck = 3 pre-existing errors; marketing suite = 5 pre-existing
failures; full web suite 40 failed / 784 passed — IDENTICAL to `main`
(verified by running the full suite on both branches: zero new failures).

## Dependencies

### Added

- `three@^0.187.0`, `@react-three/fiber@^9.8.2`, `motion@^15.0.2` (deps) and
  `@types/three` (dev) in `apps/web`. No install scripts; `allowBuilds` map
  untouched; supply-chain policy check passes.

### Rejected (with reasons)

- `@react-three/drei` — unused helpers, bundle weight; scene uses raw three via R3F.
- `gsap` — would duplicate the motion system (CSS + `motion/react` cover the needs).

## Phase 7 — Services-page motion pass (Task 2)

- Verified the regenerated `pnpm-lock.yaml` now records `three`,
  `@react-three/fiber`, `motion`, and `@types/three` in the web importer.
- Added progressive scroll reveals to the Services hero, interactive OSINT
  terminal, assessment cards, pricing cards, and closing assessment panel.
- Added restrained pointer tilt/spotlight to service and pricing cards using
  the existing shared `Tilt` primitive (2–2.5° maximum).
- Kept the services catalogue, shared pricing constants, contact destinations,
  CLI simulation engine, labels, and page section anchors unchanged.
- Reduced-motion behavior is inherited from the shared `Reveal` and `Tilt`
  primitives; no new animation library or data fetch was introduced.
- Runtime lint/typecheck/build/browser verification for this phase is pending;
  do not treat the earlier Phase 6 results as verification of these new edits.

## Phase 8 — About-page motion and depth pass (Task 3)

- Reused the shared `Reveal` primitive for the About hero copy and section
  introductions, preserving server-visible content and reduced-motion behavior.
- Added restrained shared `Tilt` depth to the Mission/Vision cards, the three
  core-pillar cards, and the existing team-photo cards; list/card entrances use
  the shared stagger constant.
- Preserved all About-page copy, section anchors, team data/photos/names/roles,
  telemetry fixture values and rotation behavior, CTAs, and route destinations.
- No new dependencies, data requests, or backend changes.
- Task 3 lint, typecheck, marketing tests, and browser verification are pending.

## Session 3 — Deferred effects completion

(Session 3 ran in a sandbox without push access and regenerated the lockfile
independently; that lockfile was verified byte-identical to the remote's own
sync in `3b4053b`, so only the effect work below was integrated onto `hello`.)

- **Services tab indicator (the documented follow-up):** the active
  highlight is one shared-layout `motion.span` (`layoutId`, spring 0.45s /
  bounce 0.12) that morphs between the four buttons. Tint + border moved
  from `.is-active` to the pill at the identical box, so the static state
  is pixel-identical; `is-active`, `aria-current`, the four buttons and the
  click contract are untouched; reduced motion collapses to the old instant
  swap via `MotionConfig reducedMotion="user"`.
- **`Reveal` wipe variant (blueprint B15, clip-path reveals):** the primitive
  gained `variant="wipe"` (final layout from the first armed frame, only the
  visible window sweeps open, `--ease-out`), plus a reduced-motion guard.
- **E42 wiring:** `Reveal` was previously dead code — now used by the homepage
  Ecosystem band (h2 wipe + supporting paragraph fade-up, copy untouched) and
  the Segments section heading + paragraph.
- **Attack Surface scroll-based diagram progression (B19):** when the section
  first scrolls into view the radar plays 01 → 02 → 03 once (~1.1s apart);
  the first user interaction permanently takes over (pending timers are
  cancelled, never re-armed). One-shot; inert in jsdom (no IntersectionObserver)
  and under `prefers-reduced-motion`.
- **`Scramble` primitive (D39, controlled technical-text decoding):** used on
  the decorative radar head label — decodes per step change and always
  resolves to the same constant text; never on first paint, never under
  reduced motion or without rAF; frame loop cancelled on unmount.
- **motionsites.ai reference (the original task list's item 4):** reviewed.
  Its showcase patterns (3D hero scenes, scroll-driven storytelling, interactive
  configurators/diagrams) map onto the implemented signature scene, radar
  progression and node graph; the gaming/crypto/e-commerce excesses stay
  excluded per the blueprint's "must not look like" guardrails.

## Phase 9 — Contact-page interaction and form feedback polish (Task 4)

- Contact hero, the secure-request form card and each direct-channel card now
  ride the shared `Reveal` primitive; the channel column staggers with the
  shared 60 ms constant. Server markup stays visible without JS and under
  `prefers-reduced-motion`; copy, links, anchors and the `space-y-5` rhythm are
  untouched, and the `role=alert`/`status` banner contracts are unchanged.
- Form feedback polish, CSS-only and scoped to `#contact` (no new copy): the
  field label warms to the brand colour while its control is focused
  (`:focus-within`), invalid controls take a single 3 px corrective shake when
  `.is-invalid` first applies, and the submit button breathes while the request
  is in flight. All three die under `prefers-reduced-motion` (the global
  kill-switch plus a local guard).
- Verification on the combined tree (Session 3 effects + Tasks 2/3 + this
  phase): lint exit 0; typecheck = the 3 pre-existing baseline errors; marketing
  suite 5 failed / 139 passed — identical to the documented baseline; production
  build exit 0 with 52/52 pages. Desktop/mobile browser inspection is still
  pending.

## Phase 10 — Pricing-page visual hierarchy and transitions (Task 5)

- MotionSites connection: the studio MCP endpoint
  (`https://studio.motionsites.ai/api/mcp`) is OAuth-protected (Supabase
  authorization server, anonymous sign-in disabled) and requires an
  interactive MotionSites account sign-in, so no MCP session could be
  established from this environment. The design content was obtained through
  the studio's public, visitor-facing surfaces instead: the 768-design
  catalogue (`/api/studio/designs`, 349 free designs) and the six
  `category=Pricing` design previews (rocket-pricing, saas-pricing-flow,
  smart-pricing, nimbus-pricing, nex-max-upgrade, 3d-studio-pricing), whose
  public preview videos were frame-sampled and analysed to extract one
  converged motion spec.
- MotionSites pricing pattern set (extracted): headline-first entrance,
  plan cards staggering left-to-right (~60–100 ms, fade + 12–24 px rise,
  smooth ease-out, no bounce), a billing toggle whose knob slides with a
  light spring, a soft price crossfade when the toggle flips, card hover
  lift (2–4 px) with border brighten, gradient CTA on the highlighted tier,
  and one slow ambient gradient (aurora) behind the header. Per the
  blueprint guardrails the gaming/crypto excesses (parallax pinning, custom
  cursor distortion) stay excluded, and no library was added.
- Mapping onto VUNVAULT (CSS + `motion` only, no new dependency): the header
  eyebrow, h1 and lede enter with the shared `Reveal` (60 ms stagger); the
  three plan cards ride `Reveal` + the services page's restrained `Tilt`
  (max 2°) with the shared `REVEAL_STAGGER_MS`; the currency toggle's active
  fill is one shared-layout `layoutId` pill (the services-tab vocabulary,
  `--grad-brand` under the white label) that slides between currencies and
  collapses to the instant swap under `MotionConfig reducedMotion="user"`;
  the displayed price crossfades once (0.35 s fade + 6 px rise) when the
  currency changes — a presentation fade only, real API prices are never
  animated numerically; cards gain the `.vv-plan:hover` treatment (lift 3 px,
  `--brand-line` border, `--sh-card` shadow); and one aurora wash
  (`--brand`/`--brand-soft` radials, 14 s ease-in-out alternate) sits behind
  the page header. All of it is scoped under `.vv-pricing` in
  `pricing/_styles/pricing.css` with explicit reduced-motion guards.
- Preserved: plans/FX live fetches and schema validation, the cookie/geo
  currency contract, `aria-pressed` and disabled-toggle semantics, all copy
  (no invented "most popular" badge — the API exposes no featured tier, so
  no fabricated hierarchy), checkout routes, `track()` analytics, FAQ
  answers, and the no-JS story (server markup ships visible; the currency
  pill ships on the initially-selected currency from SSR).
- Verification on this tree: lint exit 0; typecheck = the same 3 pre-existing
  baseline errors; marketing suite 5 failed / 139 passed — the same five
  pre-existing failures, with `pricing/pricing.test.tsx` 4/4 green on the new
  markup; production build exit 0 with 52/52 pages (with the required
  `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SITE_URL` set in the building shell).
  Desktop/mobile browser inspection remains pending and is not claimed.

## Phase 11 — Header, footer, and cross-page continuity (Task 6)

- MotionSites MCP content, now actually pulled: the studio endpoint
  (`https://studio.motionsites.ai/api/mcp`) was connected with a full OAuth
  2.1 authorization-code flow (Supabase authorization server, dynamic
  client registration, PKCE S256, RFC 8707 resource binding) after the
  account holder authorized access interactively. The fetched specs are
  stored verbatim under `docs/frontend-redesign/motionsites/` with the full
  provenance and tool/cap record in its README. The account carries no
  Studio plan: premium designs, DESIGN.md systems, background videos and
  ready-made code stay gated, and the free tier caps design opens at 4/day
  — the four fetched (`price-calculator`, `lumina-footer`, `securify-hero`,
  `distill-comparison`) cover the surfaces this phase touches. No
  third-party asset (font, video, CDN image) was adopted; patterns only.
- Header active indicator: one shared-layout `layoutId` pill (`vv-nav-pill`
  — the services-tab / pricing-toggle vocabulary; the MotionSites
  `securify-hero` pill-navbar pattern adapted to the light chrome) slides
  between the nav links as the route changes, carrying the same brand tint
  - brand line fill as the services pill, so the header joins the one
    motion/colour system instead of the old flat grey pill.
    `aria-current="page"`, hrefs, labels, the scroll-elevation pass and the
    Login/profile-chip behaviour are untouched; server markup ships the pill
    on the active link (no-JS keeps the static fill), and
    `MotionConfig reducedMotion="user"` collapses the slide to the same
    instant swap this row had before.
- Mobile drawer polish: items rise in sequence as the drawer opens
  (60–260 ms stagger; CSS-only and class-driven in `chrome.css`, no markup
  change). The stagger block sits inside `prefers-reduced-motion:
no-preference` because the global kill-switch collapses durations but not
  delays — under reduced motion items appear with the drawer exactly as
  before. Escape/route-change close, `aria-expanded`, `nav-open` body class
  and focus behaviour are untouched.
- Footer continuity: the brand column, the four link columns and the bottom
  bar ride the shared `Reveal` primitive with the `REVEAL_STAGGER_MS`
  stagger — the MotionSites `lumina-footer` staggered-entrance pattern
  (`opacity + y`, ease-out) mapped onto the repo's existing reveal system,
  not a second motion vocabulary. Column links gain a quiet 2 px translate
  slide on hover (transform only; the drawer arrow-slide vocabulary). All
  labels, hrefs, headings, variant derivation, `Free Security Scan` /
  `Scroll to top` buttons and copy are unchanged; no-JS and reduced-motion
  render the footer fully visible (`Reveal` ships no hidden state).
- `distill-scanner-comparison` (23 KB motion-engine blueprint: conveyor
  belt, scanner line, pixel dissolve, drag inertia, reduced-motion-safe
  scrub) is recorded as candidate material for a scanner-facing surface;
  deliberately not implemented in the chrome pass — it is feature-sized and
  needs its own task.

## Phase 12 — Browser inspection, B15 wipe fix, and Task 7 final audit

- Ran the previously-pending cross-browser inspection over `/`, `/services`,
  `/about`, `/contact`, `/pricing` at desktop (1440×900) and mobile
  (390×844, touch) widths, plus the JS-off and reduced-motion walkthroughs
  (full per-check results in TEST-REPORT.md). Everything passed except one
  real regression, which is fixed below. Harness notes: dev server + MSW
  worker (regenerated for dev, deleted before builds) for interactive
  checks; a throwaway port-8080 stub serving schema-valid plans/FX and 204
  consent so the pricing island and consent flow could be exercised
  end-to-end (QA harness only, never committed); JS-off verified against
  the production build (`next start`), where the no-JS contract actually
  lives; fine-pointer checks needed CDP `Emulation.setEmulatedMedia`
  (`hover`/`pointer`) because headless Chrome reports `hover: none` — and
  Tailwind v4 gates its `hover:` variants behind `@media (hover: hover)`.
- **Fixed the B15 wipe deadlock** (found by the inspection; introduced with
  the Session 3 effects): Chrome ≥128 shrinks the IntersectionObserver
  intersection rect by the target's own `clip-path`, so the armed wipe state
  (`inset(0 100% 0 0)` — zero visible width) could never reach the 0.15
  threshold and the Ecosystem heading stayed invisible on JS-on loads. The
  clip now lives on an inner `.vv-reveal-clip` wrapper (markup change only
  for `variant="wipe"`; the observed outer element keeps `opacity: 1` and
  no transform so its geometry is never clipped). No-JS and reduced-motion
  never add the arming classes, so the wrapper is inert there — re-verified
  on the rebuilt production bundle. The wipe's transition-delay (stagger)
  inline style now rides the inner wrapper for the wipe variant.
- Task 7 final audit: lint exit 0; typecheck = the 3 pre-existing errors;
  marketing suite 5 failed / 139 passed (identical five pre-existing files
  — page.test's failure re-read in full and confirmed as the roster
  fixture, not the wipe markup); production build exit 0, 52/52 pages;
  three.js still isolated in the lazy 388 kB chunk; homepage First Load JS
  285 kB (a stash-rebuild without the fix measures the same 285 kB —
  Tasks 5/6 had already grown it from the 284 kB Session 3 record; the fix
  adds ~0.1 kB page chunk). Accessibility: tab order brand → nav, focus
  rings, single h1, ordered headings, alt coverage, landmark completeness,
  contrast 18:1 body / 8.56:1 pressed / 21:1 CTA, Escape-drawer close, aria
  state sync — all pass.
- Pre-existing gaps recorded by the audit, not fixed (all pre-date the
  redesign, verified via `git log -S`): no skip-to-content link has ever
  existed in this codebase (the Phase 6 QA note describing one was
  inaccurate); the Zura widget launcher joins the tab order early when it
  mounts; the CSP-nonce middleware ships `strict-dynamic` nonces that a
  plain `next start` build never stamps on hydration chunks (dev-server CSP
  relaxes; the Cloudflare target is where that contract lives); the five
  marketing failures and three typecheck errors above. Responsive side:
  no horizontal overflow on any page at 390 px.
