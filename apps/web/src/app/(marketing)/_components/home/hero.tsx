import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { openScanner } from '../scanner/open-scanner';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Home hero — a calm, confidence-led introduction to VUNVAULT.
 * The first screen prioritises clarity, proof and a direct path to an assessment.
 */
export function Hero() {
  return (
    <section className="gx-hero" aria-labelledby="hero-heading">
      <div className="gx-hero-ground" aria-hidden="true" />
      <div className="gx-hero-fade" aria-hidden="true" />

      <div className="gx-hero-content gx-wrap">
        <div className="gx-hero-copy">
          <p className="gx-eyebrow gx-enter" style={{ '--gx-delay': '60ms' } as React.CSSProperties}>
            Independent cybersecurity expertise
          </p>
          <h1 id="hero-heading" className="gx-h1">
            <span className="gx-enter-mask" style={{ '--gx-delay': '140ms' } as React.CSSProperties}>
              <span>Security you can</span>
            </span>{' '}
            <span className="gx-enter-mask" style={{ '--gx-delay': '260ms' } as React.CSSProperties}>
              <span>
                before <span className="gx-accent">they do.</span>
              </span>
            </span>
          </h1>
          <p
            className="gx-lead gx-enter"
            style={{ '--gx-delay': '460ms' } as React.CSSProperties}
          >
            We help organisations understand their exposure, strengthen critical systems and make confident security decisions. Clear assessments, verified findings and practical guidance — delivered by people who take your trust seriously.
          </p>
          <div
            className="gx-hero-actions gx-enter"
            style={{ '--gx-delay': '580ms' } as React.CSSProperties}
          >
            <button
              type="button"
              className="gx-btn gx-btn--solid gx-btn--lg"
              data-vv-open-scanner
              onClick={openScanner}
            >
              <ShieldCheck size={17} aria-hidden="true" />
              Explore our services
            </button>
            <Link href="/products" className="gx-btn gx-btn--ghost gx-btn--lg">
              Speak with our team
            </Link>
          </div>
        </div>

        <dl
          className="gx-facts gx-enter"
          style={{ '--gx-delay': '700ms' } as React.CSSProperties}
        >
          <div className="gx-fact">
            <dt>Begin with clarity</dt>
            <dd>Understand your external exposure</dd>
          </div>
          <div className="gx-fact">
            <dt>Our approach</dt>
            <dd>Assess · Improve · Verify</dd>
          </div>
          <div className="gx-fact">
            <dt>Our commitment</dt>
            <dd>Straight answers. Responsible security.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
