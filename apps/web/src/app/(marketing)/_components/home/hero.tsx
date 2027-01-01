import Link from 'next/link';
import { HERO_CAPABILITIES } from './home-data';
import { NetworkMap } from './network-map';
import '../../_styles/hero.css';

/**
 * Homepage hero — clear service positioning, audience and next step.
 * The network visual is an illustration, not a live monitoring feed.
 */
export function Hero() {
  return (
    <section className="relative pt-12 pb-16 md:pt-20 md:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow">Africa-rooted · Global security engagements</span>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-neutral-900 tracking-tight leading-[1.1]">
            Find security weaknesses before attackers do.
          </h1>
          <p className="text-lg sm:text-xl text-neutral-600 font-normal max-w-3xl mx-auto leading-relaxed">
            VUNVAULT helps businesses, fintechs and technology teams identify weaknesses in web
            applications, APIs and infrastructure—with evidence-led findings and practical
            remediation guidance.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link href="/contact" className="btn-get-started">
              Discuss a security assessment
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center justify-center rounded-full border border-neutral-300 px-7 py-4 text-sm font-semibold text-neutral-800 transition-colors hover:border-neutral-500 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              Explore our services
            </Link>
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
                  <h2 className="hero-visual-title">Attack-surface illustration</h2>
                </div>
                <div className="glass-pill hero-status">
                  <span>ILLUSTRATIVE VIEW · NOT LIVE MONITORING</span>
                </div>
              </div>

              <div className="hero-visual-stage">
                <NetworkMap />
                <span className="hero-scanline" aria-hidden="true" />
              </div>

              <div className="hero-visual-foot">
                {HERO_CAPABILITIES.map((capability) => (
                  <div key={capability.label} className="hero-metric">
                    <span className="hero-metric-label">{capability.label}</span>
                    <span className="hero-metric-value">{capability.value}</span>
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
