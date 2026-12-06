import { ConsentBanner } from './_components/consent/consent-banner';
import { RevealRoot } from './_components/motion/reveal-root';
import { ScannerDialog } from './_components/scanner/scanner-dialog';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import './_styles/vault.css';
import './_styles/marketing-art-direction.css';

/**
 * `(marketing)` — the public site: `/`, `/about`, `/services`, `/products`,
 * `/blog`, `/blog/[slug]`, `/contact`.
 * Site chrome: the sticky auth-aware header and the footer whose variant is
 * derived from the route (or passed explicitly). The column is a flex stack
 * so the footer sits at the bottom of a short page without tricks. an earlier iteration
 * mounts the single Free Scanner dialog instance here; every opener (CTA
 * band, footer link, `data-vv-open-scanner` elements, the
 * `vunvault:open-scanner` event) flips its store. an earlier iteration adds the
 * cookie-consent banner: it appears on mount (while the consent decision is
 * unknown). The first-load preloader gate was removed — the site now renders
 * content immediately with no intro sequence.
 *
 * The redesign mounts `<RevealRoot>` here as the single scroll-reveal
 * controller for every marketing page, and imports `vault.css` — the
 * public-site design language (motion system, eyebrow/CTA/glass primitives,
 * bracket and band motifs) layered on the shared `@vunvault/ui` tokens.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="vv-marketing-shell min-h-screen bg-paper text-neutral-900 flex flex-col">
      <RevealRoot />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ScannerDialog />
      <ConsentBanner />
    </div>
  );
}
