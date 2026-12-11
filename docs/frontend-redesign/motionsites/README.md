# MotionSites Studio — MCP content source

Provenance record for the third-party motion/design reference material in
this directory. Everything here was fetched read-only from the MotionSites
Studio MCP endpoint; no third-party asset (font, video, CDN image) was
adopted into the app — only motion and layout patterns, mapped onto the
repo's existing system (CSS + `motion`, tokens only, no new dependency).

## How the content was obtained

- Endpoint: `https://studio.motionsites.ai/api/mcp` (MCP streamable HTTP,
  server `motionsites-studio` v0.1.0, protocol 2025-06-18, 26 tools).
- Auth: the endpoint is OAuth-protected (RFC 9728 protected-resource
  metadata → Supabase authorization server
  `https://eqcigemzuqsxujbbcojk.supabase.co/auth/v1`). Connection used a
  full OAuth 2.1 authorization-code flow: dynamic client registration
  (RFC 7591), PKCE S256, RFC 8707 resource indicator bound to the MCP
  resource, bearer access token (1 h) + refresh token.
- The account holder authorized the flow interactively (Supabase consent
  screen) on 2026-12-12; the earlier Phase 10 note ("no MCP session could
  be established") is superseded — Task 5's pattern set was derived from
  the studio's public surfaces before the OAuth flow was completed, and the
  MCP content below now corroborates it (see mapping).
- Account tier at fetch time: no Studio plan (`my_account` reports
  `active: false`). Consequences:
  - premium designs, DESIGN.md design systems (1/1 gated — the Apple
    system), background videos (`get_background_video`) and ready-made code
    (`create_project`/`edit_site`/`make_image`/`make_video`) stay gated;
  - the free tier allows 4 design opens per day — exactly 4 prompts were
    fetched (`get_prompt` on free designs), then the daily cap was hit;
  - catalogue browsing (`list_sections`: 130 items, `list_backgrounds`: 24,
    `search_prompts`, `list_design_md`) worked without restriction.

## Files (verbatim `get_prompt` output, ids as fetched)

| File                            | MotionSites id       | Access | Used for                            |
| ------------------------------- | -------------------- | ------ | ----------------------------------- |
| `price-calculator.md`           | `price-calculator`   | free   | Task 5 corroboration (post-hoc)     |
| `lumina-footer.md`              | `lumina-footer`      | free   | Task 6 footer entrance + link hover |
| `securify-hero.md`              | `securify-hero`      | free   | Task 6 header pill-navbar pattern   |
| `distill-scanner-comparison.md` | `distill-comparison` | free   | Recorded candidate, not implemented |

## Mapping onto the redesign

- **Task 5 (pricing, Phase 10)** — the pattern set extracted from public
  preview videos (headline-first entrance, left-to-right card stagger,
  sliding toggle fill, price crossfade, hover lift, one ambient aurora) is
  corroborated by the fetched `price-calculator` spec: dark section, mono
  uppercase eyebrow, centered headline, 2-column form/estimate layout,
  stacked comparison cards with one gradient accent card. No change to the
  shipped implementation; the spec is kept as the design-intent reference.
- **Task 6 (header/footer, Phase 11)** — `lumina-footer` contributes the
  staggered footer-entrance idea (`opacity + y`, ease-out — mapped onto the
  shared `Reveal` primitive with `REVEAL_STAGGER_MS`, not a second motion
  system) and its link-hover discipline (`transition-colors`,
  opacity/brightness-only emphasis; here a 2 px translate slide). The
  liquid-glass surface CSS itself was **not** adopted: it assumes a video
  backdrop the footer does not have, and would introduce a non-token
  surface treatment. `securify-hero` contributes the pill-navbar pattern —
  rounded, isolated, backdrop-blurred chrome with hover-only emphasis —
  realized as the shared-layout `layoutId` active pill in `site-header.tsx`
  (`.nav-active-pill`), consistent with the services tab and pricing
  toggle pills.
- **`distill-scanner-comparison`** — a complete motion-engine blueprint
  (conveyor belt of cards, scanner line with halo, dithered pixel dissolve
  on 2D canvas, token-reduction counter, drag with inertia, hover slowdown)
  whose discipline matches this repo's guardrails (auto-motion stops under
  reduced motion while drag/scrub stays usable; transform/opacity only;
  dpr capped). It maps naturally onto VUNVAULT's scanner theme but is a
  feature-sized build — recorded as candidate material for a follow-up
  task, deliberately not squeezed into the chrome pass.
