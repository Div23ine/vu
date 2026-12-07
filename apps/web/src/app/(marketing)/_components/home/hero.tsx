import Link from 'next/link';
import { ArrowDown, ArrowUpRight, Crosshair, Fingerprint, ScanLine } from 'lucide-react';
import { ParticleField } from './particle-field';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Brand-led cinematic entrance. The 3D field is illustrative artwork, not a
 * live threat feed or a representation of customer telemetry.
 */
export function Hero() {
  return (
    <section className="gx-hero vv-cinematic-hero" aria-labelledby="hero-heading" id="home">
      <div className="gx-hero-ground" aria-hidden="true" />
      <div className="gx-hero-fade" aria-hidden="true" />
      <div className="vv-hero-grid" aria-hidden="true" />
      <div className="vv-particle-stage" aria-hidden="true">
        <ParticleField />
        <span className="vv-particle-caption vv-particle-caption--top">VUNVAULT / DIGITAL EXPOSURE STUDY</span>
        <span className="vv-particle-caption vv-particle-caption--bottom">SIGNAL · EVIDENCE · RESOLUTION</span>
      </div>

      <div className="vv-floating-panels" aria-hidden="true">
        <div className="vv-glass-panel vv-glass-panel--surface">
          <span className="vv-panel-kicker"><Crosshair size={11} /> 01 / SURFACE</span>
          <span className="vv-panel-title">Attack surface</span>
          <span className="vv-panel-status"><i /> MAPPED</span>
          <span className="vv-panel-line"><i /></span>
        </div>
        <div className="vv-glass-panel vv-glass-panel--signal">
          <span className="vv-panel-kicker"><Fingerprint size={11} /> 02 / SIGNAL</span>
          <span className="vv-panel-title">Verified evidence</span>
          <span className="vv-panel-status"><i /> VALIDATED</span>
          <span className="vv-panel-wave"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>
        </div>
        <div className="vv-glass-panel vv-glass-panel--response">
          <span className="vv-panel-kicker"><ScanLine size={11} /> 03 / RESPONSE</span>
          <span className="vv-panel-title">Clear next steps</span>
          <span className="vv-panel-status"><i /> PRIORITISED</span>
        </div>
      </div>

      <div className="gx-hero-content gx-wrap">
        <div className="gx-hero-copy">
          <p className="gx-eyebrow gx-enter" style={{ '--gx-delay': '60ms' } as React.CSSProperties}>
            Independent cybersecurity · Built around evidence
          </p>
          <h1 id="hero-heading" className="gx-h1">
            <span className="gx-enter-mask" style={{ '--gx-delay': '140ms' } as React.CSSProperties}>
              <span>See the threats.</span>
            </span>{' '}
            <span className="gx-enter-mask" style={{ '--gx-delay': '260ms' } as React.CSSProperties}>
              <span><span className="gx-accent">Secure</span> what matters.</span>
            </span>
          </h1>
          <p className="gx-lead gx-enter" style={{ '--gx-delay': '460ms' } as React.CSSProperties}>
            VUNVAULT helps organisations identify security weaknesses, understand real-world risk
            and make informed decisions. Get clear assessments, verified findings and practical
            guidance from a team focused on protecting the systems your work depends on.
          </p>
          <div className="gx-hero-actions gx-enter" style={{ '--gx-delay': '580ms' } as React.CSSProperties}>
            <Link href="/services" className="gx-btn gx-btn--solid gx-btn--lg">
              Explore our services <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/contact" className="gx-btn gx-btn--ghost gx-btn--lg">
              Speak with our team
            </Link>
          </div>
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

      <a className="vv-scroll-cue" href="#platform" aria-label="Scroll to discover VUNVAULT">
        <span>SCROLL TO EXPLORE</span><ArrowDown size={13} aria-hidden="true" />
      </a>
      <span className="vv-hero-index" aria-hidden="true">01 <i /> 10</span>
    </section>
  );
}
