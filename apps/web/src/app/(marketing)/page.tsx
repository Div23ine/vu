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
import { CinematicMotion } from './_components/home/cinematic-motion';
import './_styles/homepage-cinematic.css';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: { absolute: 'VUNVAULT — Cybersecurity, made clear' },
  description:
    'Understand your security exposure, strengthen critical systems and make confident decisions with independent cybersecurity assessments and practical guidance from VUNVAULT.',
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_QA)} />
      <CinematicMotion>
        <div className="vv-home">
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
        </div>
      </CinematicMotion>
    </>
  );
}
