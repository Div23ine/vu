'use client';

import { useEffect } from 'react';

/**
 * Scroll-reveal controller for the public site.
 *
 * One IntersectionObserver, mounted once from the marketing layout, drives
 * every `[data-vv-reveal]` element on any marketing page:
 *
 * 1. It arms the system by setting `data-vv-motion='on'` on `<html>` — the
 *    only thing that makes `vault.css` hide pending elements. No JS, no
 *    attribute, no hiding: crawlers, jsdom tests and no-JS visitors always
 *    see the finished layout.
 * 2. It never arms when the visitor prefers reduced motion — content renders
 *    in place with no translation.
 * 3. Elements entering the viewport get `.is-in` once and are unobserved;
 *    a MutationObserver picks up client-rendered sections (the news grid
 *    rotation, skeletons resolving) so late content reveals too.
 *
 * The attribute is removed on unmount so a client-side navigation between
 * route groups cannot leave a stale armed state.
 */
export function RevealRoot() {
  useEffect(() => {
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const root = document.documentElement;
    root.dataset.vvMotion = 'on';

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );

    const arm = (el: Element) => {
      if (!el.classList.contains('is-in')) io.observe(el);
    };
    const scan = () => {
      document.querySelectorAll('[data-vv-reveal]').forEach(arm);
    };
    scan();

    const mo = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.hasAttribute('data-vv-reveal')) arm(node);
          node.querySelectorAll('[data-vv-reveal]').forEach(arm);
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      delete root.dataset.vvMotion;
    };
  }, []);

  return null;
}
