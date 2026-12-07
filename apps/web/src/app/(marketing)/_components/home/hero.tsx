import Link from 'next/link';
import { SignalField } from './signal-field';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * The hero — the exposure field and the promise, composed cinematically.
 *
 * The copy stack anchors the lower-left third while the particle mass
 * breathes beside it; scrolling runs the film: the copy parallaxes out with
 * a blur, the camera dives through the mass, and the field re-condenses
 * into the scan beam that the platform section below picks up. The mass is
 * illustrative artwork — it is not live monitoring data, and the HUD labels
 * say so.
 *
 * The headline keeps the reference's grammar — sentence case, mixed weight,
 * per-word blur-in — with the trust-led copy: "Security you can trust.
 * Built on proof."
 */
export function Hero() {
  return (
    <section className="gx-hero vv-cinematic-hero" aria-labelledby="hero-heading">
      <div className="vv-hero-stage">
        <div className="gx-hero-ground" aria-hidden="true" />
        <div className="vv-hero-signal" aria-hidden="true">
          <SignalField />
        </div>
        <div className="gx-hero-fade" aria-hidden="true" />

        <span className="vv-hud vv-hud--tr" aria-hidden="true">
          <i className="vv-hud-dot" />
          EXPOSURE FIELD · VISUAL STUDY — NOT LIVE DATA
        </span>
        <span className="vv-hud vv-hud--bl" aria-hidden="true">
          VUNVAULT — SECURITY, IN DEPTH
        </span>

        <div className="vv-scroll-cue" aria-hidden="true">
          <span className="vv-scroll-cue-label">Scroll to explore</span>
          <span className="vv-scroll-cue-track">
            <i className="vv-scroll-cue-runner" />
          </span>
        </div>

        <div className="gx-hero-content gx-wrap">
          <div className="gx-hero-copy">
            <p
              className="gx-eyebrow gx-enter"
              data-index="01"
              style={{ '--gx-delay': '40ms' } as React.CSSProperties}
            >
              Cybersecurity, built on evidence
            </p>
            <h1 id="hero-heading" className="gx-h1 vv-h1">
              <span className="vv-h1-line">
                <span className="vv-word" style={{ '--w': 0 } as React.CSSProperties}>
                  Security
                </span>{' '}
                <span className="vv-word" style={{ '--w': 1 } as React.CSSProperties}>
                  you
                </span>{' '}
                <span className="vv-word" style={{ '--w': 2 } as React.CSSProperties}>
                  can
                </span>{' '}
                <span className="vv-word" style={{ '--w': 3 } as React.CSSProperties}>
                  trust.
                </span>
              </span>{' '}
              <span className="vv-h1-line vv-h1-line--light">
                <span className="vv-word" style={{ '--w': 4 } as React.CSSProperties}>
                  Built
                </span>{' '}
                <span className="vv-word" style={{ '--w': 5 } as React.CSSProperties}>
                  on
                </span>{' '}
                <span
                  className="vv-word vv-word--accent"
                  style={{ '--w': 6 } as React.CSSProperties}
                >
                  proof.
                </span>
              </span>
            </h1>
            <p
              className="gx-lead gx-enter"
              style={{ '--gx-delay': '620ms' } as React.CSSProperties}
            >
              VUNVAULT helps organisations identify security weaknesses, understand real-world risk
              and make informed decisions. Get clear assessments, verified findings and practical
              guidance from a team focused on protecting the systems your work depends on.
            </p>
            <div
              className="gx-hero-actions gx-enter"
              style={{ '--gx-delay': '740ms' } as React.CSSProperties}
            >
              <Link href="/services" className="gx-btn gx-btn--solid gx-btn--lg">
                Explore our services
              </Link>
              <Link href="/contact" className="gx-btn gx-btn--ghost gx-btn--lg">
                Speak with our team
              </Link>
            </div>
          </div>

          <dl
            className="gx-facts gx-enter"
            style={{ '--gx-delay': '860ms' } as React.CSSProperties}
          >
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
      </div>
    </section>
  );
}
