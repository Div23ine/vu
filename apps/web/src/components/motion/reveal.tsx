'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@vunvault/lib';
import './motion.css';

/**
 * `Reveal` — the redesign's reusable scroll-reveal primitive.
 *
 * Semantics are those of the About page's `useReveal()` (the repo's established
 * pattern, `about/_components/about-hero.tsx`), generalised with a stagger
 * delay and reusing the same class contract so both systems agree:
 * - server markup carries NO hidden state — without JS content is visible;
 * - on the client (before first paint) the element arms into `.vv-reveal` and
 *   an IntersectionObserver adds `.is-in` when it scrolls into view;
 * - under `prefers-reduced-motion`, or without IntersectionObserver (jsdom),
 *   nothing arms and the content is simply visible.
 *
 * The transition delay (stagger) is set via inline style only once armed, so
 * server-rendered markup stays clean.
 *
 * `wipe` carries its clip on an inner `.vv-reveal-clip` wrapper, not on the
 * observed element: since Chrome 128 the IntersectionObserver intersection
 * rect accounts for the target's own `clip-path`, so a fully-clipped armed
 * element reports `intersectionRatio: 0` forever and could never trigger its
 * own `.is-in` (found in browser QA — the Ecosystem heading stayed invisible).
 * The observer targets the un-clipped outer box; the clip never hides the
 * no-JS/reduced-motion markup because those paths never add the arming
 * classes in the first place.
 */

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function prefersReducedMotion(): boolean {
  // Defensive shape (jsdom ships no matchMedia): no matchMedia → animate.
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger delay in ms; pass `index * REVEAL_STAGGER_MS` from a list. */
  delay?: number;
  /**
   * Presentation variant (blueprint Part 5):
   * - `up` (default) — fade + 16px rise, the About page's vocabulary;
   * - `wipe` — clip-path sweep (B15): the element keeps its final layout from
   *   the first frame and only the visible window eases open. Use for
   *   signature section headings, sparingly.
   */
  variant?: 'up' | 'wipe';
}

export const REVEAL_STAGGER_MS = 60;

export function Reveal({ children, className, delay = 0, variant = 'up' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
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

  const delayStyle = armed && delay > 0 ? { transitionDelay: `${delay}ms` } : undefined;

  return (
    <div
      ref={ref}
      className={cn(
        className,
        !armed
          ? undefined
          : cn('vv-reveal', shown && 'is-in', variant === 'wipe' && 'vv-reveal--wipe'),
      )}
      style={variant === 'up' ? delayStyle : undefined}
    >
      {variant === 'wipe' ? (
        <div className="vv-reveal-clip" style={delayStyle}>
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
}
