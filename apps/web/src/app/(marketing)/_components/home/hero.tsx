import { HERO_METRICS } from './home-data';
import { NetworkMap } from './network-map';
import '../../_styles/hero.css';

/**
 * Homepage hero. The network graphic is an illustrative topology, not a
 * live view of a customer's infrastructure or VUNVAULT monitoring system.
 */
export function Hero() {
  return (
    <section className="relative pt-12 pb-16 md:pt-20 md:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow">Africa-rooted · Worldwide defense</span>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-neutral-900 tracking-tight leading-[1.1]">
            Find the weaknesses before attackers do.
          </h1>
          <p className="text-lg sm:text-xl text-neutral-600 font-normal max-w-2xl mx-auto leading-relaxed">
            Human-led security testing for web applications, APIs and business-critical workflows.
            Get evidence-backed findings, clear risk priorities and practical remediation guidance.
          </p>
          <div className="flex items-center justify-center pt-4">
            <a href="#get-started" className="btn-get-started">
              Discuss your security needs
            </a>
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
                  <h2 className="hero-visual-title">Example Attack-Surface Map</h2>
                </div>
                <div className="glass-pill hero-status">
                  <span className="hero-status-dot" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                  <span>ILLUSTRATIVE VIEW</span>
                </div>
              </div>

              <div className="hero-visual-stage">
                <NetworkMap />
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
              <p className="px-4 pb-3 text-center text-[10px] text-neutral-400">
                Concept illustration only — this is not a live customer network or monitoring feed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
