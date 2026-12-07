import type { Metadata } from 'next';
import { ContactStrip } from './_components/home/contact-strip';
import { Hero } from './_components/home/hero';
import { PlatformFrame } from './_components/home/platform-frame';
import { ProcessMoment } from './_components/home/process-moment';
import { QaSection } from './_components/home/qa-section';
import { Segments } from './_components/home/segments';
import { TeamBand } from './_components/home/team-band';
import { ToolsBand } from './_components/home/tools-band';
import { Tracks } from './_components/home/tracks';
import { PricingPlans } from './_components/pricing-plans';
import { JsonLd } from '../../lib/json-ld';
import { faqJsonLd } from '../../lib/seo';
import { HOME_QA } from './_components/qa-data';

/**
 * The home route — the second generation, assembled from zero.
 *
 * The page is one argument, told in screens: the vault hero → the platform
 * shown whole → the three engagement tracks → how an engagement runs (the
 * page's one scroll moment) → who it is for → the free toolbox → the team →
 * pricing → the buyer Q&A → contact. The retired assemblies — the CVE ticker,
 * the attack-surface mapping, the insights grid, the press row and the
 * "live telemetry" widgets — presented fixture data as a live feed; the
 * rebuild drops them rather than dressing them up, which is the honest move.
 *
 * The FAQPage graph at the top mirrors the visible `HOME_QA` entries below:
 * structured data that does not match visible content is a spam signal, so
 * this line and `QaSection` stay wired together.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // `absolute` opts out of the root layout's `%s — VUNVAULT` template.
  title: { absolute: 'VUNVAULT — We find the cracks before they do' },
  description:
    'Penetration testing, continuous attack-surface monitoring and compliance-ready reporting — run by the VUNVAULT team for fintechs, SACCOs and enterprises.',
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_QA)} />
      <Hero />
      <PlatformFrame />
      <Tracks />
      <ProcessMoment />
      <Segments />
      <ToolsBand />
      <TeamBand />
      <PricingPlans />
      <QaSection />
      <ContactStrip />
    </>
  );
}
