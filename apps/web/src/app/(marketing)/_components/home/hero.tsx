import { HERO_METRICS } from './home-data';
import { NetworkMap } from './network-map';
import { SceneFrame } from '../../../../components/visuals/scene-frame';
import { Magnetic } from '../../../../components/motion/magnetic';
import '../../_styles/hero.css';

/**
 * Home hero — headline, CTA and the animated Live Attack Surface
 * panel. Server component: the copy, status, metrics and the SVG network map
 * render on the server exactly as before (tests and assistive tech depend on
 * them). Two client-side layers enhance it without ever blocking paint
 * (docs/frontend-redesign/):
 *
 * - `SceneFrame` swaps the SVG map for the WebGL security-architecture scene
 *   after hydration, only when motion is allowed, the viewport is large and
 *   WebGL exists — otherwise the SVG map IS the hero visual (reduced motion,
 *   small screens, jsdom, no-JS).
 * - `Magnetic` gives the Get Started CTA a subtle pointer nudge, inert on
 *   touch and reduced motion.
 *
 * Copy entrance is CSS-only (one staggered rise on load, `hero.css`).
 */
export function Hero() {
  return (
    <section className="relative pt-12 pb-16 md:pt-20 md:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="hero-copy text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow">Africa-rooted · Worldwide defense</span>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-neutral-900 tracking-tight leading-[1.1]">
            We Find The Cracks Before They Do
          </h1>
          <p className="text-lg sm:text-xl text-neutral-500 font-normal max-w-2xl mx-auto leading-relaxed">
            Advanced vulnerability management through intelligent automation and proactive defense
            strategies.
          </p>
          <div className="flex items-center justify-center pt-4">
            <Magnetic strength={8}>
              <a href="#get-started" className="btn-get-started">
                Get Started
              </a>
            </Magnetic>
          </div>
        </div>

        <div className="mt-14 md:mt-18 max-w-5xl mx-auto">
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
                <SceneFrame className="hero-scene">
                  <NetworkMap />
                </SceneFrame>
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
