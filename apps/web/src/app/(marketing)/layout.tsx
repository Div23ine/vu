import { ConsentBanner } from './_components/consent/consent-banner';
import { PublicPageMotion } from './_components/public-page-motion';
import { ScannerDialog } from './_components/scanner/scanner-dialog';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import './_styles/design-system.css';
import './_styles/cinematic-system.css';
import './_styles/public-page-motion.css';

/**
 * The public marketing shell. Authentication, portal routes, APIs and shared
 * application services remain outside this layout.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="gx-shell min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <PublicPageMotion />
      <SiteFooter />
      <ScannerDialog />
      <ConsentBanner />
    </div>
  );
}
