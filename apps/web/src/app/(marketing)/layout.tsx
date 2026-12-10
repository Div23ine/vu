import { MotionConfig } from 'motion/react';
import { ConsentBanner } from './_components/consent/consent-banner';
import { SiteFooter } from './_components/site-footer';
import { SiteHeader } from './_components/site-header';
import { ScrollProgress } from '../../components/motion/scroll-progress';

/**
 * `(marketing)` — the public site: `/`, `/about`, `/services`, `/products`,
 * `/blog`, `/blog/[slug]`, `/contact`.
 * Site chrome: the sticky auth-aware header and the footer whose variant is
 * derived from the route (or passed explicitly). The column is a flex stack
 * so the footer sits at the bottom of a short page without tricks. The
 * cookie-consent banner: it appears on mount (while the consent decision is
 * unknown). The first-load preloader gate was removed — the site now renders
 * content immediately with no intro sequence.
 *
 * Frontend redesign (docs/frontend-redesign/): `MotionConfig reducedMotion`
 * makes every motion component on public routes honour the user's motion
 * preference automatically, and `ScrollProgress` adds the thin reading-progress
 * bar under the header. Both are decorative layers — remove them and the
 * layout renders exactly as before.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-paper text-neutral-900 flex flex-col">
        <SiteHeader />
        <ScrollProgress />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ConsentBanner />
      </div>
    </MotionConfig>
  );
}
