# VUNVAULT Frontend Redesign — Next Steps

Session-resumption protocol (Part 14): before resuming, read all five docs in
`docs/frontend-redesign/`, run `git status`, check the branch (`hello`), inspect
recent commits, and reconcile docs against actual source. Trust source over docs.

## Current phase

**Phases 0–6 complete.** Branch `hello` contains 8 commits on top of `main`
(f98b939): docs baseline, dependencies, motion primitives, 3D hero scene,
homepage sections, polish, QA evidence. `main` untouched. No deployment.

## Completed (summary)

- Phase 0: branch safety, baseline docs, checks recorded.
- Phase 1: deps (three, @react-three/fiber, motion, @types/three) + motion
  primitives (`components/motion/`).
- Phase 2: signature R3F hero scene (shield/network/topology morphs) behind
  `scene-frame.tsx` gates; SVG fallback intact for tests/AT/reduced-motion.
- Phase 3: attack-surface radar, network node graph, segments tilt/spotlight,
  Q&A height animation, ticker mask, zero-day/pricing/insights polish.
- Phase 4: header elevation, contact feedback entrances; other pages verified
  already-cinematic and left intact.
- Phase 5: cross-page consistency, mobile, keyboard passes.
- Phase 6: lint clean; typecheck = baseline; full-suite zero-regression proof
  (identical 40 failures on main); production build passes; three.js lazy.

## Exact next actions (for the repository owner)

1. **Regenerate the lockfile** — it could not be synced via the GitHub API
   (payload size): `corepack pnpm@12.11.2 install && git commit -am
"chore(web): sync pnpm-lock.yaml for the new dependencies"`.
2. Review the diff (`git diff main...hello`) — 29 files, all inside
   `apps/web/src/app/(marketing)`, `apps/web/src/components/{motion,visuals}`,
   docs, package.json, lockfile.
3. Open the PR `hello` → `main` when satisfied. CI (`pnpm verify` + tests +
   `cf:build`) has not run in this sandbox; the build + tests + lint were run
   directly and all match baseline.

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

- Do not run `cf:build` with `public/mockServiceWorker.js` present (it is
  deleted now; regenerate only for dev-mode MSW).
- `agent-browser` QA screenshots live only in the sandbox (/tmp/qa) — they are
  evidence, not deliverables.
- The scene's artwork colours follow the same artwork exception as
  `network-map.tsx` (documented in `security-scene.tsx`).
