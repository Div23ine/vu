import { ConsentBanner } from './_components/consent/consent-banner';
import { ScannerDialog } from './_components/scanner/scanner-dialog';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import './_styles/design-system.css';
import './_styles/trust-led.css';

/**
 * `(marketing)` — the public site: `/`, `/products`, `/services`, `/pricing`,
 * `/academy`, `/about`, `/blog`, `/blog/[slug]`, `/contact`, `/status` and the
 * legal pages.
 *
 * Second-generation chrome: the dark shell (`gx-shell`) grounds every public
 * page, the fixed `gx-header` and the footer close ride on the design-system
 * sheet, and the single `Free Scanner` dialog instance mounts here — every
 * opener (header button, footer link, `data-vv-open-scanner` elements, the
 * `vunvault:open-scanner` event) flips the same store. The cookie-consent
 * banner mounts here too and keeps its behaviour contract untouched. Zura,
 * the site assistant, mounts from the root providers so it follows the
 * visitor into the portal as well.
 *
 * There is no scroll-reveal controller: the second generation animates only
 * the hero's entrance and the engagement moment — content never waits for a
 * scroll to become readable.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="gx-shell min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ScannerDialog />
      <ConsentBanner />
    </div>
  );
}
