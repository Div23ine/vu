import { HERO_METRICS } from './home-data';
import { HeroCanvas } from './hero-canvas';
import { HeroDepth } from './hero-depth';
import '../../_styles/hero-depth.css';
import '../../_styles/hero.css';

/**
 * Home hero — the vault entrance.
 *
 * The section is the site's first dark moment: a full-bleed near-black field
 * with a blueprint grid and a soft brand aurora, carrying the same headline,
 * lead, CTA and Live Attack Surface panel as before. The panel's interior
 * upgrades to `<HeroCanvas>` — an interactive, pointer-responsive
 * constellation that keeps the original illustration as its fallback.
 *
 * Entrance choreography is pure CSS (`hero.css`): eyebrow, then the two
 * headline lines through overflow masks, then the lead, CTA and panel — each
 * a `hero-enter` step with an increasing `animation-delay`. There is no
 * loading gate; content is server-rendered and the animations simply land on
 * it. The global reduced-motion block collapses every step to its final
 * frame. The `Get Started` CTA still targets the `#get-started` anchor that
 * follows the assembled home sections.
 */
export function Hero() {
  return (
    <section className="hero-section" aria-labelledby="hero-heading">
      <div className="hero-section-bg" aria-hidden="true">
        <div className="hero-aurora" />
        <div className="hero-section-grid" />
        <div className="hero-horizon" />
      </div>

      <div className="hero-section-content max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
            Africa-rooted · Worldwide defense
          </span>
          <h1
            id="hero-heading"
            className="hero-title text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.08]"
          >
            <span className="hero-line">
              <span className="hero-line-inner">We Find The Cracks</span>
            </span>
            {/* The space keeps the heading's accessible name joined:
                "We Find The Cracks Before They Do". */}{' '}
            <span className="hero-line">
              <span className="hero-line-inner">
                Before <span className="hero-title-accent">They Do</span>
              </span>
            </span>
          </h1>
          <p
            className="hero-enter text-lg sm:text-xl text-neutral-400 font-normal max-w-2xl mx-auto leading-relaxed"
            style={{ animationDelay: '0.55s' }}
          >
            Advanced vulnerability management through intelligent automation and proactive defense
            strategies.
          </p>
          <div
            className="hero-enter flex items-center justify-center pt-4"
            style={{ animationDelay: '0.7s' }}
          >
            <a href="#get-started" className="btn-get-started">
              Get Started
            </a>
          </div>
        </div>

        <div
          className="hero-enter mt-14 md:mt-18 max-w-5xl mx-auto"
          style={{ animationDelay: '0.9s' }}
        >
          <div className="hero-visual">
            <div className="hero-visual-glow" aria-hidden="true" />
            <div className="hero-grid" aria-hidden="true" />
            <div className="hero-visual-inner">
              <div className="hero-visual-head">
                <div>
                  <div className="hero-visual-eyebrow">VUNVAULT</div>
                  <h2 className="hero-visual-title">Live Attack Surface</h2>
                </div>
                <div className="glass-pill hero-status">
                  <span className="hero-status-dot" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                  <span>SYSTEM STATUS: SECURE</span>
                </div>
              </div>

              <div className="hero-visual-stage">
                <HeroCanvas />
                <HeroDepth />
                <span className="hero-scanline" aria-hidden="true" />
              </div>

              <div className="hero-visual-foot">
                {HERO_METRICS.map((metric) => (
                  <div key={metric.label} className="hero-metric">
                    <span className="hero-metric-label">{metric.label}</span>
                    <span className="hero-metric-value">{metric.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
