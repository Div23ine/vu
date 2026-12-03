'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { cn } from '@vunvault/lib';
import { CountUp } from '../../_components/motion/count-up';
import '../_styles/about.css';

/**
 * About hero — headline, dual CTAs and the four-stat strip.
 *
 * This file also hosts the page's tiny scroll-reveal hook: the deliverables
 * list no separate hook file, and the hero's stat strip is the first
 * `vv-reveal` consumer.
 *
 * `useReveal()` semantics (per the spec):
 * - the server markup carries NO hidden state — without JS the content is
 *   visible immediately;
 * - on the client (before first paint) elements arm into `.vv-reveal` and an
 *   IntersectionObserver adds `.is-in` when they scroll into view;
 * - under `prefers-reduced-motion` (or without IntersectionObserver, e.g.
 *   jsdom) nothing arms: the content is simply visible. (The stylesheet's
 *   reduced-motion block independently forces `.vv-reveal` visible, so both
 *   layers agree.)
 *
 * Redesign: the section becomes the About page's dark vault moment — same
 * near-black field, blueprint grid and breathing aurora as the home hero,
 * with the entrance choreography carried by `vault.css`'s `.hero-enter`
 * steps. The four headline figures count up once they enter view
 * (`<CountUp>`); values, labels, CTAs and destinations are unchanged.
 */

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReveal<T extends HTMLElement>(): {
  ref: React.RefObject<T | null>;
  className: string;
} {
  const ref = useRef<T>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    if (node === null) return;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) return;

    setArmed(true);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const className = !armed ? '' : shown ? 'vv-reveal is-in' : 'vv-reveal';
  return { ref, className };
}

const HERO_STATS: readonly {
  value: number;
  label: string;
  suffix: string;
  decimals: number;
}[] = [
  { value: 412, label: 'Sensors Online', suffix: '', decimals: 0 },
  { value: 1284, label: 'Assets Monitored', suffix: '', decimals: 0 },
  { value: 12904, label: 'Threats Blocked', suffix: '', decimals: 0 },
  { value: 1.2, label: 'Mean Patch Time', suffix: 's', decimals: 1 },
];

export function AboutHero() {
  const reveal = useReveal<HTMLDivElement>();

  return (
    <section className="vv-hero" aria-labelledby="about-hero-heading">
      <div className="vv-hero-bg" aria-hidden="true">
        <div className="vv-hero-aurora" />
        <div className="vv-hero-grid" />
        <div className="vv-hero-horizon" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 vv-hero-inner">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
            Africa-rooted · Worldwide defense
          </span>
          <h1
            id="about-hero-heading"
            className="vv-h1 hero-enter"
            style={{ animationDelay: '0.25s' }}
          >
            We were built where the internet is hardest to defend.
          </h1>
          <p className="vv-lead hero-enter max-w-3xl mx-auto" style={{ animationDelay: '0.45s' }}>
            VUNVAULT is a Nairobi-headquartered offensive security firm. We run adversary emulation,
            penetration testing and continuous attack-surface mapping for SACCOs, fintechs, M-Pesa
            gateway providers and enterprises — teams whose uptime is measured in livelihoods, not
            service credits.
          </p>
          <div className="vv-hero-actions hero-enter" style={{ animationDelay: '0.6s' }}>
            <Link href="/services" className="btn-get-started">
              Explore Our Services
            </Link>
            <Link href="/contact" className="vv-btn-ghost">
              <MessageCircle size={16} aria-hidden="true" />
              <span>Talk to an Engineer</span>
            </Link>
          </div>
        </div>

        <div ref={reveal.ref} className={cn('vv-stat-strip', reveal.className)}>
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="vv-stat">
              <CountUp
                to={stat.value}
                suffix={stat.suffix}
                decimals={stat.decimals}
                className="vv-stat-value"
              />
              <span className="vv-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
