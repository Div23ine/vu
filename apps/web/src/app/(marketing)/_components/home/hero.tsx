import Link from 'next/link';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Home hero — the VUNVAULT promise in one clear statement.
 * The shield visual is decorative CSS artwork; it does not imply live monitoring.
 */
export function Hero() {
  return (
    <section className="gx-hero" aria-labelledby="hero-heading">
      <div className="gx-hero-ground" aria-hidden="true" />
      <div className="gx-hero-fade" aria-hidden="true" />

      <div className="gx-hero-content gx-wrap">
        <div className="gx-hero-copy">
          <p className="gx-eyebrow gx-enter" style={{ '--gx-delay': '60ms' } as React.CSSProperties}>
            Cybersecurity, built around evidence
          </p>
          <h1 id="hero-heading" className="gx-h1">
            <span className="gx-enter-mask" style={{ '--gx-delay': '140ms' } as React.CSSProperties}>
              <span>Know your exposure.</span>
            </span>{' '}
            <span className="gx-enter-mask" style={{ '--gx-delay': '260ms' } as React.CSSProperties}>
              <span><span className="gx-accent">Strengthen</span> what matters.</span>
            </span>
          </h1>
          <p className="gx-lead gx-enter" style={{ '--gx-delay': '460ms' } as React.CSSProperties}>
            VUNVAULT helps organisations identify security weaknesses, understand real-world risk
            and make informed decisions. Get clear assessments, verified findings and practical
            guidance from a team focused on protecting the systems your work depends on.
          </p>
          <div className="gx-hero-actions gx-enter" style={{ '--gx-delay': '580ms' } as React.CSSProperties}>
            <Link href="/services" className="gx-btn gx-btn--solid gx-btn--lg">
              Explore our services
            </Link>
            <Link href="/contact" className="gx-btn gx-btn--ghost gx-btn--lg">
              Talk to our team
            </Link>
          </div>
        </div>

        <div className="vv-hero-art" aria-hidden="true">
          <div className="vv-art-halo" />
          <div className="vv-art-orbit vv-art-orbit--one"><i /></div>
          <div className="vv-art-orbit vv-art-orbit--two"><i /></div>
          <div className="vv-art-ring vv-art-ring--back" />
          <div className="vv-art-core">
            <div className="vv-art-shield">
              <div className="vv-art-shield-inner">
                <span className="vv-art-lock"><i /></span>
                <span className="vv-art-shield-line" />
              </div>
            </div>
            <span className="vv-art-core-light" />
          </div>
          <div className="vv-art-ring vv-art-ring--front" />
          <div className="vv-art-scanline" />
          <div className="vv-art-readout vv-art-readout--top">
            <span className="vv-art-pulse" /> SECURITY LAYER
            <strong>BUILT FOR RESILIENCE</strong>
          </div>
          <div className="vv-art-readout vv-art-readout--bottom">
            <span>VUNVAULT / SYSTEMS</span>
            <strong>TRUST, VERIFIED.</strong>
          </div>
          <span className="vv-art-coordinate vv-art-coordinate--left">01 — 04 / SECURE</span>
          <span className="vv-art-coordinate vv-art-coordinate--right">VV—01</span>
        </div>

        <dl className="gx-facts gx-enter" style={{ '--gx-delay': '700ms' } as React.CSSProperties}>
          <div className="gx-fact">
            <dt>Start with clarity</dt>
            <dd>Understand your security posture</dd>
          </div>
          <div className="gx-fact">
            <dt>Our method</dt>
            <dd>Assess · Improve · Verify</dd>
          </div>
          <div className="gx-fact">
            <dt>Our standard</dt>
            <dd>Clear findings. Responsible security.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
