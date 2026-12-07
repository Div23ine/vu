import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { openScanner } from '../scanner/open-scanner';
import { VaultCanvas } from './vault-canvas';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Home hero — the vault entrance.
 *
 * One screen, nothing else visible at load: the vault lattice renders behind
 * the copy (`VaultCanvas`, the page's one visual effect), the ground carries
 * the deep radial light and the seam grid, and the type arrives once — word
 * masks for the headline, a fade-up for everything after. The primary action
 * is word-for-word the header's and footer's `Run a free scan`; the secondary
 * leads to the platform page.
 *
 * The fact strip under the CTAs is the first screen's hard facts — the free
 * scan, the three engagement tracks and where the team sits. No invented
 * numbers: every fact is a published VUNVAULT fact.
 */
export function Hero() {
  return (
    <section className="gx-hero" aria-labelledby="hero-heading">
      <div className="gx-hero-ground" aria-hidden="true" />
      <VaultCanvas />
      <div className="gx-hero-fade" aria-hidden="true" />

      <div className="gx-hero-content gx-wrap">
        <div className="gx-hero-copy">
          <p className="gx-eyebrow gx-enter" style={{ '--gx-delay': '60ms' } as React.CSSProperties}>
            VUNVAULT · Security operations
          </p>
          <h1 id="hero-heading" className="gx-h1">
            <span className="gx-enter-mask" style={{ '--gx-delay': '140ms' } as React.CSSProperties}>
              <span>We find the cracks</span>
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
            Penetration testing, continuous attack-surface monitoring and compliance-ready
            reporting — run by the eight-person team behind VUNVAULT, for fintechs, SACCOs and
            enterprises at home in Africa and abroad.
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
              Run a free scan
            </button>
            <Link href="/products" className="gx-btn gx-btn--ghost gx-btn--lg">
              See the platform
            </Link>
          </div>
        </div>

        <dl
          className="gx-facts gx-enter"
          style={{ '--gx-delay': '700ms' } as React.CSSProperties}
        >
          <div className="gx-fact">
            <dt>Start here</dt>
            <dd>Free external scan, no signup</dd>
          </div>
          <div className="gx-fact">
            <dt>Three tracks</dt>
            <dd>Testing · Compliance · M-Pesa API</dd>
          </div>
          <div className="gx-fact">
            <dt>Where we sit</dt>
            <dd>Africa-rooted, worldwide defence</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
