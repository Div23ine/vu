# VUNVAULT Frontend Redesign — Baseline Inventory

Recorded at Phase 0. Source of truth is the repository itself; this file reflects the
state actually inspected on the working branch.

## Repository state

- Repository: `Div23ine/vu` (public), cloned locally.
- Base branch: `main` at `f98b93997481adcd40b74fe6858be1ad4139cc67`
  ("feat(intelligence): add Dockerised intelligence engine").
- Working branch: `hello`, created from `main` at the same commit. `main` was not
  modified. Working tree was clean at branch creation (0 uncommitted changes).
- No `hello` branch existed on the remote before this task.

## Stack (verified)

- Next.js `15.5.27` (App Router, Turbopack dev), React `19.3.1`, TypeScript `5.9.3`,
  Tailwind CSS `4.3.4` (CSS-first `@theme`, **no tailwind.config.js**).
- pnpm `12.11.2` workspace + turbo. Catalog versions in `pnpm-workspace.yaml`.
- Deployment: OpenNext Cloudflare Worker (`cf:build`). **Worker bundle size limit means
  heavy 3D code must stay in client-side leaves loaded via `next/dynamic`.**
- CSP (prod): no `unsafe-eval` (three.js GLSL is fine; nothing may `eval`), nonce +
  strict-dynamic scripts, no third-party script hosts allowed without `lib/csp.ts` change.
- MSW in unit tests with `onUnhandledRequest: 'error'` — every new fetch needs a mock
  handler or tests fail.
- `pnpm verify` gates: no `.html` files anywhere in the repo; forbidden stack is only
  `express`/`prisma`/`@prisma/client`/`joi`/`@hapi/joi` (three/R3F/motion are allowed).

## Design system (single source of truth)

- `packages/ui/src/styles/tokens.css` — every colour, radius, easing, shadow,
  gradient. Mirrored by `tokens.ts` and asserted by `tokens.test.ts`. **No hex values
  in TSX** (sanctioned exception: artwork SVGs such as `network-map.tsx`,
  `article-thumb.tsx`).
- `packages/ui/src/styles/theme.css` — Tailwind v4 `@theme` mapping incl.
  `--animate-vv-*` animation tokens.
- `packages/ui/src/styles/motion.css` — all keyframes, emitted once globally, plus the
  **global `prefers-reduced-motion` fallback** (animations collapse to one frame,
  layout intact). New keyframes should extend this system.
- Brand palette: `--brand #3b99fc`, `--brand-strong #1e7be0`, dark surfaces
  `--dark #0a0d12` → `--dark-abyss #05070a`, `--ok #10b981`, severity colours, radii
  `--r-*`, motion `--ease`, `--ease-out`, `--dur 200ms`.

## Homepage assembly (`apps/web/src/app/(marketing)/page.tsx`)

Section order (pinned by `page.test.tsx` heading sequence + "no duplicate ids"):
ComingSoonBanner → Hero → `#get-started` anchor → CveTicker → AttackSurface →
InsightsGrid → Segments → Proactive Security Ecosystem band (ZeroDayWidget +
Security Advisory card + Network Mapping card + Soft Protection tile, inlined in
page.tsx) → PricingPlans → QaSection → PressMedia → Contributors → ContactStrip.
`JsonLd faqJsonLd(HOME_QA)` emitted at top.

### Component inventory

| Component                                                                            | Render | Notes                                                                                                                                                             |
| ------------------------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `home/hero.tsx`                                                                      | Server | Headline, CTA `#get-started`, Live Attack Surface panel, `hero.css` CSS-only animations (pulse, dash, scanline)                                                   |
| `home/network-map.tsx`                                                               | Server | Static SVG artwork, 6 named nodes, role="img"; artwork hex exception                                                                                              |
| `cve-ticker.tsx`                                                                     | Server | Marquee, duplicate copy `aria-hidden`, hover pause, reduced-motion → scrollable                                                                                   |
| `home/attack-surface.tsx`                                                            | Server | 3-step static list (01/02/03 pinned copy)                                                                                                                         |
| `home/insights-grid.tsx`                                                             | Client | `usePublicContent` (`/api/v1/content`, pageSize 6, newest), 4s rotation, pause on hover/focus, no rotation under reduced motion, `.is-news-entering` stagger 70ms |
| `home/segments.tsx`                                                                  | Server | 4 cards, destinations 3× `/services#pricing`, SOC → `/services`                                                                                                   |
| `home/zero-day-widget.tsx`                                                           | Client | **Presentation teaser** — fixture constants only (`zero-day-data.ts`); UTC clock, 8s rotation, flash `zdet-flash`, presentational tabs/actions                    |
| `pricing-plans.tsx`                                                                  | Server | Display-only `PLANS` fixtures ($299 / $899 / $2,499), `id="pricing"`                                                                                              |
| `home/qa-section.tsx`                                                                | Server | Native `<details>`, content = `HOME_QA` from `qa-data.ts` (shared with Zura KB)                                                                                   |
| `home/press-media.tsx`, `home/contributors.tsx` (8 people), `home/contact-strip.tsx` | Server | Verbatim copy, pinned by tests                                                                                                                                    |
| `article-card.tsx` / `article-thumb.tsx`                                             | Server | Blog cards; thumb is generated SVG artwork                                                                                                                        |
| `site-header.tsx` / `mobile-menu.tsx`                                                | Client | Auth-aware (Login ↔ Profile via `useSession`), route-active, Escape handling, class API `is-open`/`is-active`                                                     |
| `site-footer.tsx`                                                                    | Client | Route-derived variants; scroll-to-top honors reduced motion                                                                                                       |

## Data sources

- **Fixtures (must stay illustrative, never animated as live):** `HERO_METRICS`
  (1,284 / 12,904 / 1.2s), `TICKER_ITEMS` (4 CVEs), `zero-day-data.ts` stats/feed,
  about `telemetry` fixtures, `pricing-plans` display plans. All marked
  `TODO(backend-contract): public stats endpoint`.
- **Real data (preserve exactly):** `/pricing` — server fetch `/api/v1/plans` +
  `/api/v1/fx-rates` with `PlansResponseSchema`/`FxRatesResponseSchema`, `vv_currency`
  cookie (1y, samesite=lax, secure-on-https), `x-vv-country=KE → KES`, CTA
  `/checkout?plan=<code>`; `/checkout` → `POST /api/v1/orders` → Paystack
  `authorizationUrl`; verified callback. Contact form → `POST /api/v1/contact`
  (201 → `REQ-XXXXXX`). Insights/blog → `GET /api/v1/content`. Consent →
  `POST /api/v1/consent` (policy version '2'). Waitlist → `POST /api/v1/waitlist` (202).
- Zura widget KB answers verbatim from `qa-data.ts` — marketing copy changes must
  stay in sync with the KB.

## Baseline checks (run before any modification)

- `pnpm --filter web typecheck` → **3 pre-existing errors (on main)**:
  1. `(authed)/portal/_components/portal-chrome.test.tsx(55,8)` TS2741 `showUamp`
  2. `(marketing)/_components/chrome.test.tsx(11,10)` TS2305 `OPEN_SCANNER_EVENT`
  3. `components/coming-soon.test.tsx(9,31)` TS2307 missing `portal/scanner/page`
     All three stem from the retired scanner frontend removal, not from the redesign.
- `pnpm --filter web exec vitest run "src/app/(marketing)"` → **5 failed / 139
  passed (25 files)**, pre-existing on main:
  1. `page.test.tsx` — expects 6 contributor cards, roster is 8
  2. `home-end.test.tsx` — `CONTRIBUTORS` length 6 vs 8
  3. `about-b.test.tsx` — 6 team cards vs 8 members
  4. `chrome.test.tsx` — imports removed `OPEN_SCANNER_EVENT`
  5. `zura-widget.test.tsx` — LLM-endpoint case (`The endpoint answers: …`)
- `pnpm --filter web build` — not run at Phase 0 (time budget); will be run and
  recorded before completion (Phase 6).

## Files explicitly excluded from modification

`apps/api/**`, database schemas/migrations, auth/billing logic, Paystack/Stripe
integrations, scan engines, workers, intelligence services, API contracts, infra
(terraform/nginx/PM2/VPS), production env vars, `apps/web/src/app/(authed)/**`,
`(auth)/**`, admin/portal styling, brand assets (`public/brand`, contributor/team
photographs), all fixture data files (values unchanged), pricing/checkout flow files
(behavior unchanged), consent machinery, Zura widget logic.

## Known conventions / red flags

- Anchor contracts: `#get-started`, `#pricing`, `#services-plans`, `#qa`,
  `#press-media`, `#contributors`, `#contact`, `#contact-form`, `#free-tools`,
  `#core-services`, `#request-assessment`, `#direct-channels`, `#vv-news-grid`,
  `#vv-featured`, `#catalog`, `#free-resources`, `#mission`, `#pillars`,
  `#telemetry`, `#get-started` (about).
- Class names are test API: `is-open`, `is-active`, `is-visible`, `is-leaving`,
  `is-in`, `is-flash`, `zdet-flash`, `is-news-entering`, `anchor-offset`.
- `useSession` must keep using `apiGetQuiet` (401 → null, no redirect).
- `next/image` is `unoptimized`; contributor/team `<img>` tags are deliberate.
- No `localStorage`/`sessionStorage`, no hand-written `<script>` tags, no `.html`
  files, no `runtime='edge'`.
- MSW handlers exist for: auth (401 default), public-content (6 posts), store,
  contact, consent, newsletter.
- jsdom: no WebGL — 3D scenes must feature-detect and fall back to the SVG map.
