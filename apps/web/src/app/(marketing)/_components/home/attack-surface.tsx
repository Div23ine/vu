'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@vunvault/lib';
import { Scramble } from '../../../../components/motion/scramble';
import '../../_styles/home-mid.css';

/**
 * Attack Surface Mapping section — the three-step numbered list under the
 * hero, upgraded (docs/frontend-redesign/) into an interactive, illustrative
 * exposure radar while keeping every pinned string intact: the eyebrow, the
 * h2, the intro copy and the three step texts render exactly as before.
 *
 * The steps are real buttons (`aria-pressed`) driving an illustrative SVG: a
 * reconnaissance radar whose assets enumerate on step 01, cross-reference to
 * the intelligence core on step 02, and resolve into a severity-ranked map on
 * step 03. The artwork is explicitly illustrative — no real scan happens and
 * nothing implies live findings. Keyboard: Tab through steps, Enter/Space to
 * activate. Under reduced motion every transition collapses (with the
 * staggered `transition-delay`s zeroed by the stylesheet's reduced-motion
 * block, so nothing ever waits off-screen).
 *
 * Two scroll-choreography additions (blueprint B19 + D39):
 * - When the section first scrolls into view, the radar plays its diagram
 *   progression once (01 → 02 → 03, ~1s apart) so the storytelling reads
 *   itself; the first user interaction takes over permanently (pending
 *   timers are cancelled) and from then on the steps are purely manual.
 *   One-shot: re-scrolling never replays it. Inert without
 *   IntersectionObserver (jsdom) and under `prefers-reduced-motion`.
 * - The decorative panel head decodes with a controlled character shuffle
 *   (`Scramble`, D39) as each step lands — it always resolves to the same
 *   constant label, so no information ever changes. Inert on first paint,
 *   under reduced motion and without rAF.
 */

const STEPS = [
  {
    number: '01',
    text: 'Domains, subdomains and exposed services are enumerated and scored by exposure.',
  },
  {
    number: '02',
    text: 'Each node is cross-referenced against known CVEs and misconfiguration patterns.',
  },
  {
    number: '03',
    text: 'You receive a prioritized map — not a 40-page PDF nobody reads.',
  },
] as const;

// Illustrative assets on the radar: polar coordinates around the core.
const ASSETS = [
  { angle: -118, radius: 0.34, severity: 'ok' },
  { angle: -62, radius: 0.52, severity: 'warn' },
  { angle: -12, radius: 0.78, severity: 'crit' },
  { angle: 42, radius: 0.62, severity: 'warn' },
  { angle: 96, radius: 0.4, severity: 'ok' },
  { angle: 152, radius: 0.86, severity: 'ok' },
] as const;

const SIZE = 320;
const CENTER = SIZE / 2;
const MAX_RADIUS = SIZE / 2 - 18;

function assetPoint(asset: (typeof ASSETS)[number]) {
  const angle = (asset.angle * Math.PI) / 180;
  const r = asset.radius * MAX_RADIUS;
  return {
    x: CENTER + Math.cos(angle) * r,
    y: CENTER + Math.sin(angle) * r,
  };
}

const HEADLINE = 'ILLUSTRATIVE RECONNAISSANCE VIEW';

export function AttackSurface() {
  const [active, setActive] = useState(0);
  const [userTookOver, setUserTookOver] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // One-shot scroll-based diagram progression (B19): plays the radar's story
  // 01 → 02 → 03 a single time when the section first enters the viewport.
  // Cancelled by the first user interaction and never re-armed.
  useEffect(() => {
    if (userTookOver) return;
    if (typeof IntersectionObserver === 'undefined') return; // jsdom → manual only
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const node = sectionRef.current;
    if (node === null) return;

    const timers: number[] = [];
    const play = () => {
      timers.push(window.setTimeout(() => setActive(1), 1100));
      timers.push(window.setTimeout(() => setActive(2), 2200));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          play();
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      for (const t of timers) window.clearTimeout(t);
    };
  }, [userTookOver]);

  const handleSelect = (index: number) => {
    setUserTookOver(true); // any interaction permanently owns the diagram
    setActive(index);
  };

  return (
    <section ref={sectionRef} className="py-14 md:py-20 bg-paper border-t border-neutral-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center gap-2">
          <span className="h-[2px] w-6 bg-cyan-600 rounded-full" />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
            ATTACK SURFACE MAPPING
          </span>
        </div>
        <div className="space-y-4 max-w-3xl">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 tracking-tight leading-[1.15]">
            Every login page, API and subdomain is a door. We map them all.
          </h2>
          <p className="text-neutral-500 text-base sm:text-lg leading-relaxed">
            Before a single test runs, we build a live picture of your exposed assets — the same
            view an attacker builds during reconnaissance.
          </p>
        </div>

        <div className="pt-4 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] gap-6 lg:gap-12 items-start">
          <div className="space-y-0">
            {STEPS.map((step, index) => {
              const isActive = active === index;
              return (
                <button
                  key={step.number}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelect(index)}
                  className={cn(
                    'vv-as-step w-full text-left py-5 sm:py-6 border-b border-neutral-200/80 flex items-start gap-6 sm:gap-10 px-3 rounded-xl transition-colors cursor-pointer group',
                    isActive ? 'is-active' : 'hover:bg-white/60',
                  )}
                >
                  <span
                    className={cn(
                      'text-lg sm:text-xl font-bold font-mono shrink-0 transition-colors',
                      isActive ? 'text-neutral-900' : 'text-cyan-600 group-hover:text-neutral-900',
                    )}
                  >
                    {step.number}
                  </span>
                  <p
                    className={cn(
                      'text-neutral-700 text-sm sm:text-base font-medium leading-relaxed transition-colors',
                      isActive ? 'text-neutral-900' : 'group-hover:text-neutral-900',
                    )}
                  >
                    {step.text}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="vv-as-panel" data-step={active} aria-hidden="true">
            <div className="vv-as-head">
              <Scramble text={HEADLINE} trigger={active} />
              <span className="vv-as-live-dot" />
            </div>
            <svg className="vv-as-radar" viewBox={`0 0 ${SIZE} ${SIZE}`} role="presentation">
              {/* Range rings + crosshair */}
              <circle className="vv-as-ring" cx={CENTER} cy={CENTER} r={MAX_RADIUS} />
              <circle className="vv-as-ring" cx={CENTER} cy={CENTER} r={MAX_RADIUS * 0.66} />
              <circle className="vv-as-ring" cx={CENTER} cy={CENTER} r={MAX_RADIUS * 0.33} />
              <line
                className="vv-as-ring vv-as-cross"
                x1={CENTER}
                y1={12}
                x2={CENTER}
                y2={SIZE - 12}
              />
              <line
                className="vv-as-ring vv-as-cross"
                x1={12}
                y1={CENTER}
                x2={SIZE - 12}
                y2={CENTER}
              />

              {/* Cross-reference links (step 02+) */}
              {ASSETS.map((asset, index) => {
                const point = assetPoint(asset);
                return (
                  <line
                    key={`link-${index}`}
                    className="vv-as-link"
                    style={{ '--i': index } as React.CSSProperties}
                    x1={point.x}
                    y1={point.y}
                    x2={CENTER}
                    y2={CENTER}
                  />
                );
              })}

              {/* Enumerated assets (step 01+; severity resolve on step 03) */}
              {ASSETS.map((asset, index) => {
                const point = assetPoint(asset);
                return (
                  <g key={`asset-${index}`} className={`vv-as-dot vv-as-dot--${asset.severity}`}>
                    <circle
                      style={{ '--i': index } as React.CSSProperties}
                      cx={point.x}
                      cy={point.y}
                      r={11}
                    />
                    <circle className="vv-as-dot-core" cx={point.x} cy={point.y} r={4.5} />
                  </g>
                );
              })}

              {/* The intelligence core */}
              <g className="vv-as-core">
                <circle cx={CENTER} cy={CENTER} r={22} />
                <circle cx={CENTER} cy={CENTER} r={9} />
              </g>

              {/* Priority readout (step 03) */}
              <g className="vv-as-rank">
                <rect
                  x={SIZE - 96}
                  y={22}
                  width={10}
                  height={12}
                  rx={2}
                  className="vv-as-rank-crit"
                />
                <rect
                  x={SIZE - 96}
                  y={42}
                  width={22}
                  height={12}
                  rx={2}
                  className="vv-as-rank-warn"
                />
                <rect
                  x={SIZE - 96}
                  y={62}
                  width={16}
                  height={12}
                  rx={2}
                  className="vv-as-rank-ok"
                />
              </g>
            </svg>
            <p className="vv-as-note">
              {active === 0
                ? 'Enumeration — assets and exposure scores'
                : active === 1
                  ? 'Cross-reference — CVE and misconfiguration matching'
                  : 'Prioritized map — ranked by exploitability'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
