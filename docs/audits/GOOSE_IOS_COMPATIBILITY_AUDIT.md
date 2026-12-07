# VUNVAULT iOS Compatibility Audit — Goose Instructions

You are working in the VUNVAULT monorepo: Div23ine/vu.
Repository working directory expected on the user's machine: /home/vunvault/vu.
This is an AUDIT task first. Do not implement product changes during the audit.

## Objective

Determine, with repository evidence and reproducible tests, whether the current VUNVAULT web application works correctly on:
- iPhone Safari (current iOS release and a realistically older supported iOS release, where test tooling permits)
- iPad Safari
- iOS Home Screen web-app mode (PWA-style standalone mode)
- iOS third-party browsers only to the extent their WebKit behavior can be meaningfully covered

The screenshot supplied by the owner shows the VUNVAULT cookie-consent screen in a mobile browser. Treat that only as evidence that one page rendered at one viewport; it does NOT establish that the app, authentication, portal, checkout, uploads, or other flows work on iOS.

## Non-negotiable operating rules

1. Begin by reading the repository's current instructions: AGENTS.md, CLAUDE.md, GOOSE*.md, package scripts, workspace docs, architecture docs, and relevant app-specific instructions. Follow them unless they conflict with this task.
2. Inspect the current branch, working tree, remotes, and recent commits before doing anything. Do not discard, reset, stash, overwrite, or reformat the user's existing work.
3. Work on the currently checked-out task branch if it is audit/ios-compatibility. Do not switch branches without a clear reason. Do not merge or push to main.
4. This phase is audit-only. Do not change application source, dependencies, lockfiles, configuration, migrations, infrastructure, production data, or secrets. You may create/update only the audit report file described below. If a code fix is necessary to prove a finding, describe the proposed fix and ask for a separate implementation task.
5. Never expose, print, copy into the report, or request secret values, tokens, passwords, private keys, cookies, session values, customer data, or payment data. Redact sensitive output.
6. Do not claim real iPhone testing unless a physical iPhone/iPad was actually used. Browser device emulation, Playwright WebKit, and desktop Safari are useful but are not equivalent to physical iOS Safari. Label each test environment precisely.
7. Do not make network calls to production endpoints that could create accounts, charge money, send messages, submit forms, or mutate customer data. Use local/staging and safe test fixtures. Do not attempt real payments.
8. Do not stop after a superficial scan. Inspect the full relevant frontend and API flows, run safe existing checks, and record exact evidence, commands, results, and limitations.

## Audit scope

### A. Establish the actual app architecture
- Identify the Next.js version, React version, router, frontend app path, API app path, package manager, workspace layout, runtime/deployment adapter, and supported browsers declared in the repo.
- Inspect root and app-specific package scripts, Next config, middleware, CSP/security headers, environment validation, API client, auth/session implementation, and routing.
- Identify all user-critical flows and their routes/components: marketing, cookie consent/preferences, signup, login, password reset, email verification, onboarding, authenticated portal/dashboard, admin, checkout/payment, file upload/download, forms, and logout/session expiry. Include only flows that actually exist.

### B. Responsive layout and interaction
- Review global CSS, design tokens, breakpoints, layout primitives, navigation, dialogs, menus, tables, charts, toasts, forms, cookie consent, and all major route layouts.
- Check narrow widths (320, 360, 375, 390, 414 CSS px), common iPhone dimensions, and tablet widths in portrait/landscape.
- Look for horizontal overflow, clipped content, fixed/sticky elements obscuring content, modal overflow, tiny tap targets, hover-only controls, keyboard overlap, safe-area issues, and content that assumes a mouse.
- Check viewport metadata and safe-area handling (viewport-fit=cover, env(safe-area-inset-* )) where relevant.
- Check text zoom/dynamic type behavior, reduced motion, focus visibility, semantic controls, accessible names, and keyboard navigation.
- Verify cookie-consent controls remain reachable and operable at small widths, including Customize Preferences and policy links.

### C. iOS Safari / WebKit compatibility
Inspect for browser-specific assumptions and APIs, including:
- unsupported or inconsistently supported CSS/JS features for the stated iOS support range
- 100vh/dynamic viewport units, fixed positioning, overscroll, scroll locking, sticky positioning, backdrop-filter, CSS masks, safe-area insets, input zoom, date/time/file inputs, clipboard, downloads, share APIs, and media capture
- focus/blur behavior, virtual keyboard resizing, autofill, password managers, form submission, and input types
- storage behavior, quota/eviction, private browsing limitations, IndexedDB/local storage usage, and cross-context storage
- service worker registration/update behavior, cache invalidation, offline fallbacks, and standalone-mode differences
- permissions and feature detection. Prefer feature detection over user-agent sniffing.
For every concern, cite the exact file and line(s), explain whether it is a confirmed defect, a risk, or not applicable.

### D. Authentication, sessions, and security
- Trace signup/login/session refresh/logout and any OAuth or email-verification redirects through frontend and API.
- Verify cookie attributes and behavior: Secure, HttpOnly, SameSite, Path, Domain, expiry, and cross-origin credential handling. Confirm behavior against the actual deployment origins/config; do not infer from names alone.
- Check CSRF protections, CORS, redirects, callback URLs, CSP, and any browser storage use for auth tokens.
- Consider Safari ITP and cross-site cookie restrictions where relevant.
- Do not weaken security controls to make a test pass. Do not print cookie values or credentials.

### E. Payments, uploads, and other high-risk flows
- Trace checkout/payment initiation and return/webhook status handling, but use safe test mode or local fixtures only.
- Check iOS Safari behavior for file selection, camera/photo library selection, upload progress, cancellation, downloads, and large files.
- Check any external identity, analytics, CAPTCHA, maps, chat, or embedded content for iOS compatibility and third-party cookie dependencies.
- Identify any flows that cannot be tested safely or without owner credentials and report them as unverified, not passed.

### F. PWA / Home Screen readiness
Inspect actual repository files and deployment behavior for:
- Web App Manifest (Next App Router app/manifest.ts or manifest.json, or equivalent), app name/short name, id, start URL, scope, standalone display mode, theme/background colors, and icon declarations.
- Valid icon assets and sizes, including Apple touch icon, and whether metadata actually emits the required tags.
- Apple-specific status-bar and standalone metadata only where appropriate.
- Service worker, caching strategy, update lifecycle, offline behavior, and whether authenticated/private API responses are excluded from unsafe caching.
- HTTPS and correct manifest/service-worker scope in deployment.
- Add-to-Home-Screen instructions appropriate to iOS; do not assume an automatic install prompt exists in Safari.
- Push notification support only if the app has or intends to have it. For iOS/iPadOS, distinguish Home Screen web-app requirements from ordinary Safari-tab behavior and verify permission must follow a user gesture.
Do not add a manifest, icons, service worker, push system, or install prompt in this audit phase.

### G. Automated checks and browser testing
- Discover existing tests and scripts first. Run safe lint, typecheck, unit tests, build, and relevant e2e tests if feasible.
- Determine whether Playwright WebKit, Safari Web Inspector, BrowserStack, or physical iOS devices are available. Do not install paid services or alter dependencies just for this audit.
- If Playwright WebKit is already available, test representative routes and flows at mobile/tablet viewport sizes. Include console errors, failed requests, screenshots/artifacts where safe, and exact commands.
- If no actual iOS device is available, explicitly state that physical iOS Safari validation remains outstanding.
- Check the app in standalone-like mode only where the tooling can accurately model it; describe the limitation.
- Never mark a flow passed solely because the home page loads.

## Required deliverable

Create or update only:

docs/audits/IOS_COMPATIBILITY_AUDIT.md

Create the parent directory if needed. The report must include:

1. Executive verdict: one of
   - iOS compatible — verified
   - Partially compatible — issues found
   - Not yet verified
   - Not compatible — blocking issues found
2. Audit date, commit SHA, branch, tool/browser versions, and exact test environments.
3. Architecture summary and tested route/flow inventory.
4. A findings table with severity (Critical/High/Medium/Low), status (Confirmed/Risk/Unverified), evidence (file + line), user impact, reproduction/test, and recommended remediation.
5. A compatibility matrix for iPhone Safari, iPad Safari, Home Screen standalone mode, and automated WebKit. Use Pass/Fail/Partial/Not tested, with evidence.
6. PWA readiness checklist with explicit evidence for manifest, icons, metadata, service worker, HTTPS, offline behavior, and push (if applicable).
7. Authentication/session, checkout, upload, and cookie-consent findings.
8. Commands run and their results. Include failures as-is with concise diagnosis; do not hide failures.
9. Known limitations and anything requiring owner-provided device/account access.
10. A prioritized remediation plan. Separate necessary compatibility fixes from optional PWA enhancements. Do not implement them in this task.

## Quality bar

- Every finding must be evidence-based. Include repository-relative file paths and line numbers; use short code excerpts only when useful.
- Distinguish confirmed behavior from assumptions and from unsupported claims.
- If an expected feature is absent, say "not found in inspected paths" and list what was inspected; do not claim global absence based on one file.
- Do not call the site "iOS supported" simply because it is responsive or loads in a mobile browser.
- Keep the report actionable and concise enough for an engineer to work through, but thorough enough that another engineer can reproduce the conclusions.

## Completion response

When done, report:
- the executive verdict
- number of Critical/High/Medium/Low findings
- what tests actually ran
- whether a physical iPhone/iPad was used
- the report path
- any blocking questions that genuinely require the owner

Do not implement fixes or merge anything. Continue through the audit without asking routine questions; ask only if a genuinely blocking decision or missing credential/device access prevents safe progress.
