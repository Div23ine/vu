import Link from 'next/link';
import { Terminal } from 'lucide-react';
import '../_styles/services.css';

/**
 * Services hero — kicker, headline, lead, dual CTAs and the trust
 * line. Server component; copy verbatim. `Try the free OSINT tools` targets
 * the inline CLI's `#free-tools` anchor further down this same page.
 *
 * Redesign: the page's dark vault moment. Behind the copy a radar sweep —
 * a rotating conic beam under a radial mask — turns slowly over the
 * blueprint grid; the entrance choreography is the shared `.hero-enter`
 * sequence from `vault.css`. Copy, destinations and the trust line are
 * unchanged.
 */
export function ServicesHero() {
  return (
    <section className="vv-svc-hero" aria-labelledby="services-hero-heading">
      <div className="vv-svc-hero-bg" aria-hidden="true">
        <div className="vv-svc-radar" />
        <div className="vv-svc-hero-grid" />
        <div className="vv-svc-hero-horizon" />
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 vv-svc-hero-inner">
        <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
          Enterprise Security Solutions
        </span>
        <h1
          id="services-hero-heading"
          className="vv-headline hero-enter text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1]"
          style={{ animationDelay: '0.25s' }}
        >
          Application penetration testing, surface reconnaissance and proactive threat mitigation.
        </h1>
        <p
          className="vv-section-lede hero-enter max-w-3xl mx-auto"
          style={{ animationDelay: '0.45s' }}
        >
          VUNVAULT combines manual, human-led penetration testing with continuous automated
          attack-surface reconnaissance. Every engagement is delivered under a mutual NDA, mapped to
          the compliance frameworks your regulator actually audits against, and handed back with
          remediation steps your engineers can ship.
        </p>
        <div
          className="hero-enter flex flex-wrap items-center justify-center gap-3 pt-3"
          style={{ animationDelay: '0.6s' }}
        >
          <Link href="/contact" className="btn-get-started">
            Request Assessment
          </Link>
          <a href="#free-tools" className="vv-svc-ghost">
            <Terminal size={16} aria-hidden="true" />
            <span>Try the free OSINT tools</span>
          </a>
        </div>
        <div
          className="hero-enter vv-svc-trust pt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono"
          style={{ animationDelay: '0.75s' }}
        >
          <span>NDA-backed</span>
          <span className="w-1 h-1 rounded-full bg-brand/50" aria-hidden="true" />
          <span>OWASP-aligned</span>
          <span className="w-1 h-1 rounded-full bg-brand/50" aria-hidden="true" />
          <span>Central Bank ready</span>
          <span className="w-1 h-1 rounded-full bg-brand/50" aria-hidden="true" />
          <span>Africa-rooted · Worldwide</span>
        </div>
      </div>
    </section>
  );
}
