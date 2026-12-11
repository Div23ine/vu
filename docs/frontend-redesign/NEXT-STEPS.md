# VUNVAULT Frontend Redesign — Next Steps

Session-resumption protocol (Part 14): before resuming, read all five docs in
`docs/frontend-redesign/`, run `git status`, check the branch (`hello`), inspect
recent commits, and reconcile docs against actual source. Trust source over docs.

## Current phase

**Complete.** All redesign work is on the remote `hello` branch (11 commits on
top of `main` @ f98b939), end-to-end verified against a fresh clone.

## Remote structure (11 commits, oldest first)

1. `docs(frontend-redesign): record redesign baseline and implementation plan` — the 5 docs
2. `feat(web): add three, @react-three/fiber and motion for the cinematic hero` — package.json
3. `feat(web): add reusable motion primitives` — `components/motion/*` (5 files)
4. `feat(web): signature 3D hero scene with progressive SVG fallback` — security-scene, scene-frame
5. `feat(web): wire hero scene, magnetic CTA and MotionConfig layout` — layout, hero.tsx
6. `feat(web): hero entrance, scene-frame styles and ticker edge fade` — hero.css
7. `feat(web): interactive attack-surface radar and network node graph` — attack-surface, network-graph, page.tsx
8. `feat(web): segments tilt, Q&A accordion reveal and header elevation` — segments, qa-section, site-header
9. `feat(web): zero-day widget panel depth and micro-interactions` — zero-day-widget.tsx + css
10. `feat(web): homepage redesign styles for radar, graph and drawer` — home-mid.css, chrome.css
11. `feat(web): pricing featured glow and contact feedback animation` — academy-pricing.css, contact.css

(The original 8-commit local history was condensed when synced through the
GitHub API after sandbox recycles; the file contents are identical to what the
full local verification suite ran against — see TEST-REPORT.md's remote
verification section.)

## Exact next actions (for the repository owner)

1. **Regenerate the lockfile** — `pnpm-lock.yaml` could not be synced via the
   GitHub API (472 kB exceeds a single-call payload): `corepack pnpm@12.11.2
   install && git commit -am "chore(web): sync pnpm-lock.yaml for the new
   dependencies"`.
2. Review the diff (`git diff main...hello`) — 28 changed files, all inside
   `apps/web/src/app/(marketing)`, `apps/web/src/components/{motion,visuals}`,
   docs, package.json (+ the pending lockfile).
3. Open the PR `hello` → `main` when satisfied. CI (`pnpm verify` + tests +
   `cf:build`) has not run in the sandbox; typecheck, lint, tests and the
   production build were run directly on the remote branch and all match the
   pre-redesign baseline.

## Recommended follow-ups (NOT in this scope, backlog only)

- Fix the 5 pre-existing marketing test failures (stale 8-vs-6 roster fixtures
  ×3, `OPEN_SCANNER_EVENT` import, zura LLM case) — they fail identically on
  `main` and are unrelated to the redesign.
- A public stats endpoint would let `HERO_METRICS`/ticker values become real
  (they are deliberately NOT animated today — blueprint requirement).
- If the owner wants GSAP-style pinned storytelling later, add it as a separate
  spike; the current system deliberately stays CSS + motion only.
- Consider animating the services tab indicator with `motion` layoutId if the
  tab row ever feels static (left untouched — it already moves via IO states).

## Known cautions

- Do not run `cf:build` with `public/mockServiceWorker.js` present (never
  committed by this work; regenerate only for dev-mode MSW).
- The scene's artwork colours follow the same artwork exception as
  `network-map.tsx` (documented in `security-scene.tsx`).
- `pnpm format:check` flags `consent.css` — pre-existing on `main`, untouched
  by this redesign; all 28 pushed files are prettier-clean.
