import { ConsentBanner } from './_components/consent/consent-banner';
import { ScannerDialog } from './_components/scanner/scanner-dialog';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import './_styles/design-system.css';
import './_styles/cinematic-system.css';

/**
 * `(marketing)` — the public site: `/`, `/about`, `/services`, `/products`,
 * `/blog`, `/blog/[slug]`, `/contact`.
 *
 * Site chrome: the sticky auth-aware header and the footer whose variant is
 * derived from the route (or passed explicitly). The column is a flex stack
 * so the footer sits at the bottom of a short page without tricks. The
 * single Free Scanner dialog instance mounts here; every opener (CTA band,
 * footer link, `data-vv-open-scanner` elements, the `vunvault:open-scanner`
 * event) flips its store. The cookie-consent banner appears on mount (while
 * the consent decision is unknown).
 *
 * The visual system is one sheet — `design-system.css`, its tokens derived
 * from the logo fills (deep navy ground, azure signal) — plus the homepage's
 * cinematic motion layer. The earlier token remap iterations (trust-led,
 * brand-refresh, reference-direction and their motion sheets) have been
 * retired: they contradicted each other and the logo.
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
