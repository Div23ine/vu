'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Native-scroll choreography for the public homepage. */
export function CinematicMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>(':scope > section'));
    if (!sections.length) return;
    root.dataset.vvMotionReady = 'true';
    sections.forEach((section, index) => { section.dataset.vvScene = String(index + 1).padStart(2, '0'); });
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) (entry.target as HTMLElement).classList.toggle('vv-scene-visible', entry.isIntersecting);
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    sections.forEach((section) => observer.observe(section));
    let frame = 0;
    const update = () => {
      frame = 0;
      const viewport = Math.max(window.innerHeight, 1);
      sections.forEach((section, index) => {
        const rect = section.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (viewport - rect.top) / (viewport + rect.height)));
        section.style.setProperty('--vv-scene-progress', progress.toFixed(3));
        if (section.classList.contains('vv-cinematic-hero')) {
          const heroProgress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height, 1)));
          section.style.setProperty('--vv-hero-progress', heroProgress.toFixed(3));
        }
        section.style.setProperty('--vv-scene-drift', String((progress - 0.5) * -22) + 'px');
        section.style.setProperty('--vv-scene-glow-x', String(82 - progress * 28) + '%');
        section.style.setProperty('--vv-scene-glow-opacity', String(0.12 + progress * 0.16));
        const handoff = Math.max(0, Math.min(1, (viewport * 0.92 - rect.top) / (viewport * 0.72)));
        section.style.setProperty('--vv-scene-handoff', handoff.toFixed(3));
        if (index > 0) {
          const previous = sections[index - 1];
          const previousRect = previous.getBoundingClientRect();
          const exit = Math.max(0, Math.min(1, (viewport - previousRect.bottom) / (viewport * 0.72)));
          previous.style.setProperty('--vv-scene-exit', exit.toFixed(3));
        }
      });
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      root.removeAttribute('data-vv-motion-ready');
      sections.forEach((section) => {
        delete section.dataset.vvScene;
        section.classList.remove('vv-scene-visible');
        section.style.removeProperty('--vv-scene-progress');
        section.style.removeProperty('--vv-hero-progress');
        section.style.removeProperty('--vv-scene-drift');
        section.style.removeProperty('--vv-scene-glow-x');
        section.style.removeProperty('--vv-scene-glow-opacity');
        section.style.removeProperty('--vv-scene-handoff');
        section.style.removeProperty('--vv-scene-exit');
      });
    };
  }, []);
  return <div ref={rootRef} className="vv-cinematic-page">{children}</div>;
}