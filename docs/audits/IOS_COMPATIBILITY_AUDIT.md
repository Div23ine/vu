# VUNVAULT iOS Compatibility Audit

**Verdict: Not yet verified**

- **Audit date:** 2026-12-05
- **Source revision inspected:** `main` at `a8eb47544353877894cbdcd3d00d2a911a6042ad`
- **Audit branch:** `audit/ios-compatibility`
- **Scope:** source/configuration review of the main VUNVAULT web app (`apps/web`) and the supporting API flows that affect Safari.
- **Execution environment:** GitHub repository source inspection only. No local checkout, Node/pnpm process, browser process, remote server shell, or physical iPhone/iPad was available to this audit.
- **Versions declared by the repository:** Node `>=22 <23`; pnpm `12.11.2`; Next.js catalog `^15.5.27`; React catalog `^19.3.1`; Playwright `^1.65.0`. Actual installed versions were not inspected.
- **Browser test setup declared by the repository:** Playwright project `chromium`, Desktop Chrome device profile, base URL `http://127.0.0.1:3100`. CI installs Chromium only.

This is a code audit, not a claim that VUNVAULT has been tested on real iOS Safari. The owner's screenshot demonstrates that the consent UI was rendered at one phone-sized browser viewport; it does not establish the OS/browser version or verify the authenticated product flows.

## Executive summary

The repository is a responsive Next.js web application, not a native iOS application. The architecture uses standard web technologies and has several positive compatibility choices: mobile navigation styles, responsive consent-sheet rules, HttpOnly session cookies, credentialed API fetches, reduced-motion styling, and browser-native WebAuthn APIs. The image-upload pipeline also falls back to the original validated image if browser-side bitmap/canvas compression fails.

I found no source-level evidence that the ordinary website is deliberately blocked on iOS. However, **iOS compatibility remains unverified** because the checked-in E2E configuration runs Chromium only and this audit could not launch a local browser or use a physical Apple device.

The main iOS-specific risks to validate are:
1. Six separate one-character OTP inputs may not work reliably with iOS one-time-code AutoFill.
2. Blob downloads revoke their object URLs immediately after clicking a hidden download link; this needs real Safari verification.
3. The cookie-consent sheet uses `vh` rather than dynamic viewport units on mobile, which may interact poorly with Safari's changing browser chrome on short screens.
4. The consent dialog declares itself modal but does not implement a focus trap.

## Architecture and app surface

| Area | Repository evidence |
|---|---|
| Main frontend | `apps/web`, Next.js App Router |
| UI | React 19, Tailwind CSS 4, shared `@vunvault/ui` components and app-specific CSS |
| API | `apps/api`, Fastify 5 |
| Shared browser API client | `packages/lib/src/api/client.ts` |
| Deployment adapter | `@opennextjs/cloudflare`, Cloudflare Worker |
| Workspace | pnpm + Turborepo |
| Main browser E2E | Playwright, Chromium only |
| Native iOS project | Not found in the inspected repository tree |
| Main PWA manifest | Not found in the inspected repository tree |
| Production service worker | No application service-worker registration/source found in inspected paths |

### Important routes present

- Public/marketing: `/`, `/about`, `/services`, `/pricing`, `/products`, `/blog`, `/contact`, `/privacy`, `/cookie-policy`, `/terms`.
- Authentication: `/login`, `/login/mfa`, `/login/mfa/setup`, `/signup`, `/signup/enroll`, `/accept-invite`, `/newsletter/confirm`.
- Client portal: `/portal`, `/portal/scans`, `/portal/scans/[id]`, `/portal/billing`, `/portal/security`, `/portal/profile`, `/portal/advisories`, `/portal/licences`, `/portal/academy`, `/portal/scanner`.
- Admin: `/admin`, `/admin/scan-queue`, `/admin/zero-day`, `/admin/users`, `/admin/content`, `/admin/audit`, `/admin/profile`, `/admin/payments`.
- Checkout: `/checkout`, `/checkout/callback`, `/checkout/cancelled`, `/checkout/success/[reference]`.

## Findings

Severity counts: **Critical 0 · High 0 · Medium 3 · Low 3**.

| ID | Severity | Status | Evidence | User impact / reproduction | Recommendation |
|---|---|---|---|---|---|
| IOS-01 | Medium | Confirmed code issue; iOS impact needs device verification | `apps/web/src/app/(marketing)/_components/consent/consent-banner.tsx:81-89, 142-150`; lines 29-32 explicitly say no focus trap is specified. | The consent element has `role="dialog"` and `aria-modal="true"`, initially focuses Accept All, but no Tab/Shift+Tab containment or focus restoration on final close is implemented. Keyboard/assistive-technology users can move focus outside a dialog announced as modal. Verify with VoiceOver + external keyboard and Safari keyboard navigation. | Implement a tested accessible modal/focus-management pattern, or change semantics if it is intentionally non-modal. Ensure focus is restored after accept/essential-only/save. |
| IOS-02 | Medium | Risk | `apps/web/src/app/(auth)/login/_components/otp-input.tsx:103-126` | Each of six inputs has `maxLength={1}` and `autoComplete="one-time-code"`; `handleChange` strips digits and keeps only the final character. If iOS AutoFill inserts the complete SMS code into one focused input, the other digits may be lost. This is not confirmed without a physical iPhone test. | Test SMS AutoFill on supported iOS versions. Prefer one semantic input with a six-character value and visually segmented presentation, or explicitly handle a multi-digit AutoFill insertion in the first field. |
| IOS-03 | Medium | Risk | `apps/web/src/app/(authed)/portal/billing/_hooks/use-billing.ts:96-108`; same immediate-revoke pattern in `apps/web/src/app/(authed)/admin/scan-queue/_components/scan-terminal-dialog.tsx:52-64`. | The app creates a Blob URL, clicks a hidden `<a download>`, removes it, and immediately revokes the URL. Invoice PDFs, CSV exports and scan logs depend on this pattern. Safari download handling must be verified; immediate revocation can race the browser's consumption of the Blob URL. | Test invoice PDF, CSV and log downloads on real iOS Safari. If unreliable, defer revocation until after the browser has consumed the URL, or use a server response with an attachment disposition / openable same-origin URL. |
| IOS-04 | Low | Risk | `apps/web/src/app/(marketing)/_styles/consent.css:59-64, 395-432` | The consent sheet is capped using `88vh`/ `92vh` and scrolls internally. On iOS Safari, the visible viewport changes as browser chrome expands/collapses; legacy `vh` sizing can leave the bottom sheet too tall on short/landscape screens. Responsive breakpoints are present, so this is a targeted risk rather than a confirmed clipping defect. | Test at 320–414 CSS px and landscape with Safari bars expanded/collapsed. Consider `dvh` with a `vh` fallback and safe-area-aware bottom padding. |
| IOS-05 | Low | Confirmed missing capability in inspected paths | Recursive repository tree: no `apps/web/src/app/manifest.ts`, `manifest.json`, or equivalent app manifest. `apps/web/src/app/layout.tsx:71-101` sets application name and favicon; tree contains `apps/web/src/app/apple-icon.png` and `icon.png`. | The website can be opened in Safari, but a complete installable PWA experience is not configured by a manifest in the inspected app. Home Screen launch metadata, scope, standalone display and manifest icon declarations are therefore not established. This is not a blocker for ordinary Safari browsing. | If Home Screen installation is a product goal, add a valid manifest, verify generated icon metadata and test Add to Home Screen. Do not add a service worker until cache/privacy rules are designed. |
| IOS-06 | Low | Confirmed test-coverage gap | `playwright.config.ts:1-42`; `.github/workflows/ci.yml:170-184` | The Playwright project list contains only Chromium/Desktop Chrome; CI explicitly installs Chromium. No WebKit project or Safari device matrix is configured. Existing E2E tests are smoke tests for public/auth/portal/admin flows, not iOS tests. | Add a Playwright WebKit project and responsive viewport coverage where supported. Treat WebKit automation as supplementary; it is not a substitute for physical iPhone/iPad Safari. |

## Compatibility matrix

| Target | Result | Evidence / limitation |
|---|---|---|
| iPhone Safari | Not tested | No physical iPhone or iOS Safari browser session available. Owner screenshot is one unverified browser rendering, not a controlled test. |
| iPad Safari | Not tested | No physical iPad or iPadOS Safari session available. |
| iOS Home Screen standalone | Partial / not configured | Apple icon assets exist; no app manifest or production service worker found in inspected paths. |
| Automated WebKit | Not tested | Playwright config and CI are Chromium-only. |
| Chromium desktop E2E | Configured, not run by this audit | Existing tests/config inspected in source; no test command was executed here. |

## PWA readiness

| Requirement | Finding |
|---|---|
| Web app manifest | Not found in the inspected `apps/web` app tree. |
| App name / short name / scope / start URL / standalone display | Not established without a manifest. |
| Icons | `apps/web/src/app/apple-icon.png`, `apps/web/src/app/icon.png`, and `apps/web/public/favicon.ico` exist. Next.js metadata conventions can emit icon links, but the generated production HTML was not inspected. |
| Apple touch icon metadata | Apple icon file exists; generated HTML tags were not runtime-verified. |
| Theme color | Root layout exports `viewport.themeColor`. |
| Service worker | No production application worker registration/source found. The repository's MSW worker is a test/development mock worker; `apps/web/next.config.ts:55-75` explicitly prevents the generated mock worker from being shipped in a normal production build. |
| Offline behavior | Not implemented/verified as an application PWA capability in inspected paths. |
| HTTPS | Deployment/security configuration expects HTTPS; Next config adds HSTS. Live production response headers were not checked. |
| Push | No production web-push implementation identified in inspected frontend paths. Not required for basic iOS web compatibility. |

## Authentication, cookies and API

Positive source-level observations:

- `apps/api/src/plugins/cookies.ts:14-47, 67-102` defines access, refresh, MFA and CSRF cookies. Access/refresh/MFA cookies are HttpOnly; the CSRF cookie is intentionally script-readable for the double-submit pattern.
- Cookie options use Secure outside development and SameSite Lax for access/MFA/CSRF, Strict for refresh. The refresh cookie is scoped to `/api/v1/auth`.
- `packages/lib/src/api/client.ts` sends `credentials: 'include'` and attaches the readable CSRF cookie to mutations.
- `apps/api/src/plugins/cors.ts:5-32` uses an exact configured origin allowlist with credentials; it does not reflect arbitrary origins.
- `apps/web/src/middleware.ts` uses Web Crypto for its nonce and keeps the middleware browser/edge-compatible.
- `apps/web/src/app/providers.tsx:41-46` bootstraps CSRF once on mount.

These patterns are compatible in principle with same-site web/API subdomains when the deployed cookie domain, API origin, web origin and HTTPS configuration are correct. The actual production values and Set-Cookie behavior were not inspected, so cross-subdomain Safari session persistence is **not verified**. Safari ITP and OAuth callback behavior need real-device testing.

## Cookie consent

The consent component is mounted by the marketing layout. It has a responsive mobile bottom-sheet breakpoint, scrollable content, wrapped action buttons and reduced-motion rules. Accept All, Essential Only and Customize Preferences are present. The preference submission uses the shared API client and the API sets a one-year readable `vv_consent` policy-version cookie after recording the decision.

The confirmed concern is modal focus management: the markup announces a modal but the component explicitly documents that it has no focus trap. The mobile sheet also uses `vh` sizing rather than dynamic viewport sizing.

## Payments and uploads

- Billing uses Stripe Elements for card details; the raw card number/CVC are not intended to pass through the VUNVAULT API. This is source evidence only, not an iOS Stripe Elements checkout test.
- Invoice PDF and CSV exports use authenticated fetch requests and Blob URL downloads. The immediate object-URL revocation is an iOS Safari verification risk.
- Admin avatar upload validates and prepares the image, requests a presigned URL, PUTs the file directly to storage, then confirms the object with the API. The upload helper uses `createImageBitmap` and canvas for compression but catches browser compression failures and falls back to the validated original image. Actual iOS camera/photo-library selection, memory pressure and large-file behavior were not tested.
- No live checkout/payment or storage mutation was performed.

## Test inventory and execution

### Existing test infrastructure inspected

- Unit/component tests exist for consent, authentication/MFA, billing, portal, admin and security-related components.
- E2E specs exist for public pages, auth, portal and admin.
- The Playwright web server uses the Next development server on port 3100 and MSW fixtures; no API/database process is needed for that E2E configuration.
- CI installs Chromium and runs the Playwright suite.

### Commands run by this audit

**None.** This audit used repository source retrieval and static inspection only. It did not have an executable checkout or terminal, so it did not run pnpm install, lint, typecheck, unit tests, build, Playwright, or a browser session. No results are represented as passing.

## Prioritized remediation and verification plan

1. **Fix/verify consent accessibility:** implement focus containment/restoration or adjust modal semantics; add keyboard and screen-reader regression tests.
2. **Verify iOS OTP AutoFill:** test with real SMS AutoFill on an iPhone. Change to a single semantic OTP input or support full-code insertion into the segmented inputs.
3. **Verify downloads:** test invoice PDF, CSV and scan-log Blob downloads on iOS Safari. Adjust URL lifecycle or use attachment URLs if necessary.
4. **Verify short-screen layout:** test consent sheet and auth/portal/admin navigation at 320, 360, 375, 390 and 414 CSS px, in portrait/landscape, with Safari browser chrome expanded/collapsed. Test the virtual keyboard on login, signup and OTP.
5. **Add WebKit automation:** introduce a Playwright WebKit project and repeat the safe UI flows. Record the actual WebKit version and remember that Playwright WebKit is not identical to shipping iOS Safari.
6. **Physical device pass:** verify iPhone Safari and iPad Safari, including login/session refresh, MFA/OTP, consent persistence, Stripe Elements test mode, file picker/upload, invoice download, navigation, back/forward, tab background/restore and logout.
7. **Optional PWA work:** if Home Screen installation is required, add manifest/icon declarations and test standalone mode. Design private-cache exclusions before introducing a service worker.

## Owner/device access needed for final verification

A physical iPhone (iOS version) and iPad (iPadOS version) are required to close the device-specific findings. A safe staging/test account and test payment provider mode are required for authenticated checkout and portal flows. Do not send passwords or session cookies in chat; enter credentials only in the local browser/test environment.

---

**Final audit conclusion:** VUNVAULT's web architecture and responsive styling are promising for iOS Safari, and there is no source-level reason to label it inherently incompatible. However, the repository currently has no WebKit E2E coverage, the PWA install path is incomplete, and several browser-specific interactions need physical-device validation. The defensible status is **Not yet verified**, not “iOS compatible — verified.”


## Implementation follow-up (branch: `fix/ios-compatibility`)

The following mitigations were added after the source audit:

- **IOS-02 OTP AutoFill:** the first OTP input is now the sole `autocomplete="one-time-code"` field and permits a six-character native insertion. The component distributes a multi-digit insertion across the six visual slots. Added component tests for full-code AutoFill, partial insertion, non-digit filtering, and ordinary one-digit entry.
- **IOS-03 Blob downloads:** invoice/CSV and scan-log Blob URLs are no longer revoked synchronously. Revocation is deferred for 60 seconds to allow Safari time to consume the URL. Added a timer-based unit test for the billing download helper and changed the PDF test to assert that revocation is not immediate.
- **IOS-06 WebKit coverage:** Playwright now defines Desktop Safari/WebKit and iPhone 13/WebKit-emulation projects. CI installs the WebKit browser alongside Chromium. Added WebKit-only responsive checks for the cookie-consent dialog and login form at 320, 360, 375, 390 and 414 CSS-pixel widths.

**Important verification status:** these code and test changes were committed to the implementation branch, but the test suite, typecheck, build, Playwright WebKit suite, and CI have not yet been executed in a local/CI runtime by this audit. The iPhone 13 Playwright project is browser emulation, not physical iOS Safari. IOS-02 and IOS-03 should therefore be treated as mitigated in source but not yet runtime-verified. Physical iPhone/iPad validation remains outstanding. IOS-01 (consent modal focus management) and IOS-04 (dynamic viewport sizing) remain open for a separate targeted fix/verification.


### CI result for the implementation PR

GitHub Actions was triggered for PR #91, but the workflow did not reach lint, typecheck, unit tests, or Playwright. Multiple jobs failed during `pnpm install --frozen-lockfile` with:

`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH` — the current `catalogs` configuration does not match the value stored in `pnpm-lock.yaml`.

The browser-test job was skipped as a consequence. This is a repository dependency/lockfile consistency blocker, not a test failure in the iOS changes. The lockfile was not changed as part of this compatibility patch. Refreshing and reviewing `pnpm-lock.yaml` with the repository's intended pnpm/catalog configuration is required before CI can validate these changes.


## Second implementation follow-up (branch: `fix/ios-compatibility`)

The remaining source-level issues and the CI install blocker have now been addressed in the branch:

- **IOS-01 consent modal focus:** added a document-level Tab/Shift+Tab focus loop that recalculates visible controls when the preferences panel opens/closes. The dialog now has a programmatic focus fallback, and after the saved-choice exit transition it restores focus to the element that was active before the consent dialog opened. Added unit coverage for quick-choice focus wrapping, preference-panel focus wrapping and focus restoration.
- **IOS-04 dynamic viewport/safe area:** retained `vh` declarations as fallbacks and added `dvh` max-height declarations. The mobile bottom sheet adds iOS safe-area inset padding and contained momentum scrolling. Added WebKit checks for portrait and short-landscape viewports.
- **WebKit accessibility regression:** added browser tests for keyboard focus containment in both quick-choice and custom-preferences states.
- **CI lockfile mismatch:** the workspace's TypeScript catalog was `~5.9.3`, while the lockfile's `catalogs.default.typescript.specifier` is `~5.9.3` and the locked importer resolutions are TypeScript 5.9.3. Updated the workspace catalog to `~5.9.3` to match the already-locked catalog. No dependency version was newly resolved and no lockfile package graph was regenerated by this targeted correction.

**Verification status:** GitHub Actions has been triggered for the updated branch head. At the time this note was added, the latest CI, CodeQL and security runs were queued; there is no passing result to report yet. The code changes and new tests have not been executed in a local runtime by this source-editing session. The previous CI attempt's catalog mismatch is addressed at the source/config level, but only a successful frozen install and subsequent CI jobs can confirm it.

**Still requires physical Apple hardware:** actual iPhone/iPad Safari session and cookie persistence, SMS OTP AutoFill, native download hand-off, file/photo picker and upload, VoiceOver behavior, and Safari browser-chrome/keyboard interactions. Playwright's iPhone-sized WebKit project remains emulation, not a physical iOS device.


The iOS safe-area follow-up also sets Next.js `viewportFit: 'cover'` in the root viewport metadata so the CSS `env(safe-area-inset-*)` values can be applied on devices that expose the display cutout/home-indicator areas. The WebKit E2E viewport test now asserts that the generated viewport metadata includes `viewport-fit=cover`.


## TypeScript version correction

The workspace TypeScript catalog is pinned to `~5.9.3`. The pnpm lockfile catalog, all importer resolutions, package records, and snapshot references have been normalized to TypeScript `5.9.3`; no TypeScript 6.x or 7.x lockfile references remain. CI must still complete a frozen install and the test jobs to verify the lockfile operationally.
