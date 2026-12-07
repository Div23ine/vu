'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * The page clock — one scroll choreography for the whole homepage.
 *
 * Native scrolling stays native: nothing is jacked or smoothed. On every
 * animation-frame-batched scroll tick this provider writes two things onto
 * each direct-child section:
 *
 *  - `--vv-p` — that section's 0→1 travel through the viewport, for gentle
 *    parallax drift and glow placement;
 *  - `.vv-inview` — an IntersectionObserver class that triggers the CSS
 *    reveal choreography (staggered, blur-in, per-section).
 *
 * The hero additionally receives `--vv-scrub` — the 0→1 progress across its
 * sticky scroll track — which drives the copy exit and the canvas phases
 * (`signal-field.tsx` computes its own scrub from the same geometry; CSS
 * owns only the copy's presentation).
 *
 * Contracts: `data-vv-motion-ready` is only present while JS runs, and every
 * reveal style is gated behind it — no-JS visitors see the finished page.
 * `prefers-reduced-motion` collapses the reveals globally (the shared
 * `@vunvault/ui` block plus this sheet's own guard). Everything set here is
 * removed on teardown.
 */
export function CinematicMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (root === null) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>(':scope > section'));
    if (sections.length === 0) return;

    root.dataset.vvMotionReady = 'true';
    sections.forEach((section, index) => {
      section.dataset.vvScene = String(index + 1).padStart(2, '0');
    });

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // jsdom (and very old browsers) have no IntersectionObserver: sections
    // then simply render finished — the reveals never hide content.
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && !reduced) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            (entry.target as HTMLElement).classList.toggle('vv-inview', entry.isIntersecting);
          }
        },
        { rootMargin: '0px 0px -14% 0px', threshold: 0.06 },
      );
      sections.forEach((section) => observer?.observe(section));
    } else {
      sections.forEach((section) => section.classList.add('vv-inview'));
    }

    const viewport = () => Math.max(window.innerHeight, 1);
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = viewport();
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        section.style.setProperty('--vv-p', progress.toFixed(3));
        if (section.classList.contains('vv-cinematic-hero')) {
          const track = rect.height - vh;
          const scrub = track > 0 ? Math.max(0, Math.min(1, -rect.top / track)) : 0;
          section.style.setProperty('--vv-scrub', scrub.toFixed(3));
        }
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    if (reduced) {
      // One static pass: content sits in its final state; no drift, no scrub.
      update();
      return () => {
        delete root.dataset.vvMotionReady;
        sections.forEach((section) => {
          delete section.dataset.vvScene;
          section.style.removeProperty('--vv-p');
          section.style.removeProperty('--vv-scrub');
        });
      };
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      delete root.dataset.vvMotionReady;
      sections.forEach((section) => {
        delete section.dataset.vvScene;
        section.classList.remove('vv-inview');
        section.style.removeProperty('--vv-p');
        section.style.removeProperty('--vv-scrub');
      });
    };
  }, []);

  return (
    <div ref={rootRef} className="vv-cinematic-page">
      {children}
    </div>
  );
}
