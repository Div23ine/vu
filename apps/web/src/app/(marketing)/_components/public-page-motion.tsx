'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Lightweight entrance choreography for public routes outside the homepage.
 * The homepage owns its own cinematic scroll timeline. Other marketing pages
 * receive a restrained, one-time section reveal without changing their layout,
 * content, navigation, or data-fetching behaviour.
 */
export function PublicPageMotion() {
  const pathname = usePathname();

  useEffect(() => {
    // The homepage already runs its own canvas + scroll choreography.
    if (pathname === '/') return;

    const main = document.querySelector<HTMLElement>('.gx-shell main');
    if (!main) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || typeof IntersectionObserver === 'undefined') return;

    const sections = Array.from(main.querySelectorAll<HTMLElement>('section'));
    if (sections.length === 0) return;

    main.dataset.vvPublicMotionReady = 'true';
    sections.forEach((section) => {
      section.dataset.vvPublicReveal = 'true';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target as HTMLElement;
          section.classList.add('vv-public-visible');
          observer.unobserve(section);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    );

    sections.forEach((section) => observer.observe(section));

    return () => {
      observer.disconnect();
      delete main.dataset.vvPublicMotionReady;
      sections.forEach((section) => {
        delete section.dataset.vvPublicReveal;
        section.classList.remove('vv-public-visible');
      });
    };
  }, [pathname]);

  return null;
}
