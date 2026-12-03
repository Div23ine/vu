import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import '../../_styles/home-mid.css';

/**
 * Organisation segments — "Tailored Defense Strategies".
 *
 * The design's cards were anchors without a real destination; the
 * catalog routes the first three to `/services#pricing` and the SOC card to
 * `/services`. Copy, tags and arrows are verbatim. Server component.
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
    <section className="py-12 md:py-20 bg-paper">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10" data-vv-reveal>
          <div className="vv-eyebrow justify-center" data-index="03">
            Tailored Defense Strategies
          </div>
          <h2 className="vv-headline text-2xl sm:text-3xl md:text-4xl font-bold text-neutral-900 tracking-tight">
            How Can VUNVAULT Help You?
          </h2>
          <p className="text-neutral-500 text-sm md:text-base">
            Select your organization type for customized vulnerability assessments.
          </p>
        </div>
        <div className="vv-seg-grid">
          {SEGMENTS.map((segment, index) => (
            <Link
              key={segment.title}
              href={segment.href}
              className="vv-seg-card vv-bracket"
              data-vv-reveal
              style={{ '--vv-delay': `${index * 90}ms` } as React.CSSProperties}
            >
              <div className="vv-seg-body">
                <div className="vv-seg-top">
                  <h3 className="vv-seg-title">{segment.title}</h3>
                  <span className="vv-seg-tag">{segment.tag}</span>
                </div>
                <p className="vv-seg-text">{segment.text}</p>
              </div>
              <span className="vv-seg-arrow" aria-hidden="true">
                <ArrowRight size={18} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
