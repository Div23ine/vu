import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Who runs on VUNVAULT — the audience router.
 *
 * Copy is verbatim from the published segments; each card routes to the
 * pricing block on the services page (or the services index for the SOC
 * card), exactly as the previous version did. The link is the whole card:
 * it lifts, its border brightens, nothing tilts.
 */
const SEGMENTS = [
  {
    title: 'I run a Small Business',
    tag: 'Starter Scan',
    text: 'Affordable starter vulnerability scans with clear, actionable executive reporting.',
    href: '/services#pricing',
  },
  {
    title: 'I’m in a SACCO or Fintech',
    tag: 'Compliance Ready',
    text: 'Regulation-aware security testing for financial institutions & Central Bank readiness.',
    href: '/services#pricing',
  },
  {
    title: 'I’m in IT / Enterprise',
    tag: 'Retainer Protection',
    text: 'Full-scope retainer testing and board-ready reporting for complex estates.',
    href: '/services#pricing',
  },
  {
    title: 'I run a SOC / Security Team',
    tag: 'Purple Team',
    text: 'Adversary emulation, detection-rule validation and purple-team exercises that harden your SOC.',
    href: '/services',
  },
] as const;

export function Segments() {
  return (
    <section className="gx-section" id="segments" aria-labelledby="segments-heading">
      <div className="gx-wrap">
        <div className="gx-section-head">
          <p className="gx-eyebrow" data-index="04">
            Who it is for
          </p>
          <h2 id="segments-heading" className="gx-h2">
            Built for the teams that can’t afford a breach.
          </h2>
        </div>
        <div className="gx-duo-grid gx-duo-grid--4">
          {SEGMENTS.map((segment) => (
            <Link key={segment.title} href={segment.href} className="gx-card gx-seg gx-card--link">
              <span className="gx-tag">{segment.tag}</span>
              <span className="gx-h3">{segment.title}</span>
              <span className="gx-body">{segment.text}</span>
              <span className="gx-link gx-seg-go">
                <span className="gx-link-label">Match my track</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
