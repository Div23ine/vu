'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@vunvault/lib';

/**
 * Count-up metric.
 *
 * Numbers that matter — sensors online, assets monitored, threats blocked —
 * count up once when they scroll into view, so the eye lands on motion that
 * means something instead of a static dashboard figure.
 *
 * Behaviour contract:
 *
 * - Server-rendered markup shows the FINAL value (SEO, hydration parity);
 *   the animation is purely a client-side repaint triggered on visibility.
 * - The accessible value rides `aria-label` on the wrapper, so screen readers
 *   announce the finished figure and never the intermediate frames.
 * - `prefers-reduced-motion` (or a missing IntersectionObserver, e.g. jsdom)
 *   renders the final value with no animation.
 * - Animation runs once, on a single `requestAnimationFrame` chain with an
 *   ease-out curve; the loop stops at the target and cleans itself up.
 */

export interface CountUpProps {
  /** Final numeric value. */
  to: number;
  /** Decimal places to render (defaults to 0). */
  decimals?: number;
  /** Prefix/suffix rendered adjacent to the number, e.g. "s". */
  prefix?: string;
  suffix?: string;
  /** Duration of the count in milliseconds (defaults to 1400). */
  duration?: number;
  /** Separator grouping for integers (defaults to locale commas). */
  group?: boolean;
  className?: string;
}

function format(value: number, decimals: number, group: boolean): string {
  const fixed = value.toFixed(decimals);
  if (!group) return fixed;
  const [int = '0', ...fracParts] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = fracParts.join('.');
  return frac !== '' ? `${grouped}.${frac}` : grouped;
}

export function CountUp({
  to,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1400,
  group = true,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(() => format(to, decimals, group));

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined' || duration <= 0) {
      setDisplay(format(to, decimals, group));
      return;
    }

    let raf = 0;
    let started = false;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        if (started) return;
        started = true;

        const t0 = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(format(to * eased, decimals, group));
          if (t < 1) {
            raf = requestAnimationFrame(step);
          } else {
            setDisplay(format(to, decimals, group));
          }
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, decimals, group, duration]);

  const finalText = `${prefix}${format(to, decimals, group)}${suffix}`;

  return (
    <span ref={ref} className={cn('vv-stat-value', className)} aria-label={finalText}>
      <span aria-hidden="true">
        {prefix}
        {display}
        {suffix}
      </span>
    </span>
  );
}
