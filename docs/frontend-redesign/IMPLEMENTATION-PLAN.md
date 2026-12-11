# VUNVAULT Frontend Redesign — Implementation Plan

## Objective

Upgrade the existing public marketing site into a premium, cinematic cybersecurity
experience — one coherent VUNVAULT product — while preserving identity, content,
navigation, data flows, accessibility behavior and test contracts. Frontend only.
No production deployment.

## Visual direction

- Deep navy / dark architectural environments with azure-cyan lighting; emerald
  reserved for security states. Existing tokens only (`--brand`, `--dark`,
  `--grad-*`, `--ok`).
- Dark cinematic sections (hero, ecosystem band, CLI, telemetry) interleaved with
  light paper sections — do not darken everything.
- Motion vocabulary: ease-out entrances, ease for hovers, <300ms UI transitions,
  transform/opacity only, springs for gestures, reduced-motion honored everywhere.

## Dependency decisions (evaluated per Part 7)

| Dependency                | Decision               | Why / where                                                                                                                                                              |
| ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `three`                   | **Add**                | Signature 3D hero scene (particle architecture, morphing topology).                                                                                                      |
| `@react-three/fiber`      | **Add**                | React 19-compatible declarative three; scene lives in a client leaf.                                                                                                     |
| `@react-three/drei`       | **Rejected**           | Scene needs only Points/LineSegments/custom shader — drei adds hundreds of KB for helpers we do not use. Smallest practical combination wins.                            |
| `motion` (`motion/react`) | **Add**                | Scroll progress, magnetic CTA, layout animations, reveals; the only component-animation lib. Layout/spring/scroll features CSS cannot do.                                |
| `gsap`                    | **Rejected**           | Scroll choreography achieved with CSS `position: sticky` + `useScroll`; adding GSAP alongside motion duplicates systems (blueprint forbids competing animation systems). |
| CSS                       | **Existing, extended** | All ambient/loop effects (scanline, marquee, pulses, drift) stay CSS-driven in `motion.css` / page styles.                                                               |

Install strategy: `--filter web` only (client leaf); no new env vars; no install
scripts (three/R3F/motion ship none — `allowBuilds` untouched).

### Bundle strategy

- The 3D scene is imported **only** via `next/dynamic(() => import(...), { ssr: false })`
  inside a client component, so three.js lands in a lazy static chunk, never in the
  OpenNext Worker SSR bundle.
- Loading order: server-rendered hero (headline + SVG network map) paints
  immediately; the scene mounts after hydration **only when** WebGL is available,
  viewport is not tiny, and `prefers-reduced-motion` is off. Fallback stays the
  existing SVG map (also used by jsdom tests, reduced motion, no-WebGL).
- Scene perf: single canvas, dpr capped `[1, 1.75]`, IntersectionObserver pauses
  rendering off-screen, antialias off (points + additive glow don't need it),
  ~2–3k particles, no postprocessing.

## Architecture

New shared code follows existing conventions (`apps/web/src/components/` already
hosts cross-page components):

```
apps/web/src/components/motion/
  reveal.tsx        — in-view staggered reveal (IntersectionObserver), reduced-motion aware
  magnetic.tsx      — pointer-follow spring wrapper for primary CTAs
  scroll-progress.tsx — top reading-progress bar (useScroll + scaleX)
  tilt.tsx          — subtle 2–3deg 3D card tilt, pointer-fine only, reduced-motion off
  spotlight.css     — cursor-following radial highlight for cards
apps/web/src/components/visuals/
  security-scene.tsx  — R3F signature scene (client, dynamically imported)
  scene-frame.tsx     — WebGL/size/reduced-motion feature detection + canvas mount + SVG fallback
```

Existing page styles are extended in place: `hero.css`, `home-mid.css`,
`chrome.css`, `services.css`, `about.css`, `contact.css`, `home-end.css`,
`zero-day-widget.css`. New keyframes go in `packages/ui/src/styles/motion.css`
(extend the shared system; no duplicate animation systems).

## Effect mapping (Part 5 spec → implementation)

- A1–A10 signature 3D hero: `security-scene.tsx` — particle architecture morphing
  shield → network topology → infrastructure grid; pointer-responsive rotation;
  ambient glow sprites; formation/dissolution cycles.
- A9 SVG connections + headline reveals: existing SVG map (fallback) + hero text
  entrance (CSS, once).
- B11–B20 scroll: `scroll-progress.tsx` (progress bar); hero panel parallax
  (subtle translateY via motion `useScroll`); Attack Surface step activation on
  scroll into view (IntersectionObserver); sticky tab row on Services already
  exists — polished; **B19 scroll-based diagram progression** (Session 3): the
  radar plays its 01→02→03 story once when the section first enters view,
  then hands control to the user permanently; **B15 clip-path reveals**
  (Session 3): `Reveal variant="wipe"` — final layout from the first armed
  frame, only the visible window sweeps. No scroll-jacking; scrolling always
  native.
- C21–C24 interactive architecture: Network Mapping card gets a clickable
  illustrative node graph (preserving `Selected Node: Core-K8s` /
  `Auto-Discovered` contract); Attack Surface gets an illustrative exposure
  diagram synced to the 3 steps.
- C25–C27 cards: spotlight cards (segments, service cards, pricing cards),
  subtle tilt (max ~3deg), magnetic primary CTAs (hero + request band).
- C28–C32: FAQ stays native `<details>` (+ height animation via CSS grid trick,
  markup unchanged); nav active indicator animated (header underline);
  **Services tab indicator** (Session 3): one shared-layout `layoutId` pill
  morphs between the four tabs (`motion/react` spring), `is-active`/`aria-current`
  contracts untouched; mobile drawer transitions already class-driven — kept,
  polished.
- D33–D39 terminal: existing `inline-cli` preserved; presentation polish only.
  It is already clearly a simulation (IDLE/SCANNING/COMPLETE states).
  **D39** (Session 3): `Scramble` primitive — controlled character decode on the
  radar head label, always resolving to the same constant text, never on first
  paint, never under reduced motion.
- E40–E45 typography: section-heading reveals via `reveal.tsx` — **wired in
  Session 3** (Ecosystem band h2 uses the `wipe` variant, supporting copy and
  the Segments heading use the default fade-up); **no animated counters** —
  hero metrics are fixtures and must not imply live measurement.
- F46–F57: route changes stay native Next (no blocking transitions); article
  image zoom on hover (CSS); skeleton states already exist; form feedback states
  already exist — focus/validation styling polished; nothing blocks content.

## Page-by-page plan

1. **Homepage** — cinematic hero (3D scene + fallback), scroll progress, upgraded
   ticker badges, interactive attack-surface diagram, segments spotlight/tilt,
   ecosystem band depth (interactive node graph in Network Mapping card),
   zero-day panel polish, pricing card hierarchy, FAQ transition, press/contributor/
   contact polish. All copy, ids, links, data behavior unchanged.
2. **Services** — hero polish, animated tab indicator, service card depth, CLI
   presentation polish. Offerings/pricing/request contracts untouched.
3. **About** — hero entrance, mission/pillar card depth, telemetry untouched
   behavior (already rich), reveal system reused. Team roster/photos untouched.
4. **Contact** — field focus states, success/error transitions, card polish.
   Form API/validation/submission behavior untouched.
5. **Pricing** — plan hierarchy, currency toggle pill animation, card polish.
   Data flow (API fetch, FX, cookie, checkout) untouched.
6. **Header/Footer** — animated active indicator, elevation on scroll, drawer
   polish. Session logic, routes, a11y untouched.

## Accessibility requirements (mandatory)

- `prefers-reduced-motion`: global kill-switch already exists in `motion.css`;
  3D scene never mounts under reduced motion (SVG fallback stays); all new CSS
  animations get explicit reduced-motion guards where the global fallback is
  insufficient (e.g. loops must stop, not just speed up).
- Keyboard: all interactive additions are real `<button>`/`<a>` elements with
  visible focus rings (token `--brand` outline). No `tabindex > 0`. Node graph
  buttons get aria-pressed + labels.
- Decorative canvas/SVG hidden from AT (`aria-hidden`), informational text in DOM.
- Reduced-motion mode retains a complete, usable website (existing guarantee).

## Performance requirements (mandatory)

- Animate transform/opacity only; no layout-triggering animations.
- 3D: lazy chunk, capped dpr, pause off-screen, cleanup listeners/RAF on unmount.
- No new fetches. No new env vars. No new fonts. No large images.
- Keep server components server-rendered; client islands only where interaction
  demands (existing client components stay client).

## Acceptance criteria per phase

- Phase 0: branch `hello` from `main` HEAD; clean tree; docs recorded; baseline
  checks recorded (3 TS errors, 5 test failures — all pre-existing).
- Phase 1: primitives in `components/motion`, tokens respected, no duplicate
  animation systems, reduced-motion honored.
- Phase 2: hero renders with and without WebGL; SSR content unchanged for tests;
  no blocking of first paint; scene paused off-screen.
- Phase 3: every homepage section keeps its copy, ids, links and data behavior;
  visual continuity; mobile usable; no horizontal overflow at 360–1920px.
- Phase 4: secondary pages same language; forms/pricing/navigation intact.
- Phase 6: typecheck/lint/tests no worse than baseline (same 3 + 5 known issues
  only); `pnpm --filter web build` passes; browser smoke at multiple viewports;
  reduced-motion verified; console free of new errors.
