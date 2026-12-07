import { ConsentBanner } from './_components/consent/consent-banner';
import { ScannerDialog } from './_components/scanner/scanner-dialog';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import './_styles/design-system.css';
import './_styles/trust-led.css';
import './_styles/brand-refresh.css';
import './_styles/premium-cyber-motion.css';
import './_styles/reference-direction.css';
import './_styles/cinematic-scroll-motion.css';

/**
 * Public marketing surfaces share one visual system. Scanner, consent,
 * navigation and footer behaviours remain mounted exactly once here.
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
