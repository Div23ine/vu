'use client';

import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * One scroll choreography for the homepage. Native scrolling remains in
 * control; ScrollTrigger only scrubs scene progress and reveals content.
 */
export function CinematicMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useGSAP(() => {
    const root = rootRef.current;
    if (!root) return;

    const home = root.querySelector<HTMLElement>('.vv-home');
    if (!home) return;
    const sections = Array.from(home.querySelectorAll<HTMLElement>(':scope > section'));
    if (!sections.length) return;

    const motionPreference = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    if (!motionPreference || motionPreference.matches) return;

    root.dataset.vvMotionReady = 'true';
    sections.forEach((section, index) => {
      section.dataset.vvScene = String(index + 1).padStart(2, '0');
    });

    sections.forEach((section) => {
      gsap.fromTo(
        section,
        { '--vv-scene-progress': 0 },
        {
          '--vv-scene-progress': 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        },
      );

      if (section.classList.contains('vv-cinematic-hero')) return;

      const targets = section.querySelectorAll<HTMLElement>(
        '.gx-section-head, .gx-split-copy, .gx-split-visual, .gx-track, .gx-chapter, .gx-term, .gx-platform-photo, .gx-team-card, .gx-plan, .gx-qa-item, .gx-channel, .gx-social-link',
      );

      if (!targets.length) return;
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y: 30, filter: 'blur(5px)' },
        {
          autoAlpha: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.9,
          stagger: 0.065,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        },
      );
    });

    const refresh = () => ScrollTrigger.refresh();
    const frame = window.requestAnimationFrame(refresh);
    return () => {
      window.cancelAnimationFrame(frame);
      delete root.dataset.vvMotionReady;
      sections.forEach((section) => {
        delete section.dataset.vvScene;
        section.style.removeProperty('--vv-scene-progress');
      });
    };
  }, { scope: rootRef, dependencies: [], revertOnUpdate: true });

  return (
    <div ref={rootRef} className="vv-cinematic-page">
      {children}
    </div>
  );
}
