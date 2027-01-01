import type { Metadata } from 'next';
import { AboutHero } from './_components/about-hero';
import { GetStarted } from './_components/get-started';
import { MissionVision } from './_components/mission-vision';
import { Pillars } from './_components/pillars';
import { AboutTeam } from './_components/team';
import { AboutTelemetry } from './_components/telemetry';

/**
 * `/about` — company introduction, mission, pillars, verified team,
 * engagement deliverables and contact invitation.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/about' },
  description:
    'Meet VUNVAULT, an online cybersecurity company built by a distributed multidisciplinary team, with a Nairobi operational base planned for Q1 2027.',
  title: { absolute: 'About VUNVAULT — A Distributed Cybersecurity Team' },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <MissionVision />
      <Pillars />
      <AboutTeam />
      <AboutTelemetry />
      <GetStarted />
    </>
  );
}
