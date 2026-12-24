'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@vunvault/lib';

/**
 * `SceneFrame` — the progressive-enhancement mount for the WebGL hero scene.
 *
 * The children ARE the product: the existing server-rendered SVG network map
 * paints with the page, is what jsdom unit tests assert, what screen readers
 * label, and what no-JS visitors see. The 3D scene only ever *replaces* it on
 * top, after hydration, when ALL gates pass — in order:
 *
 * 1. `prefers-reduced-motion: reduce` → never mount (reduced motion keeps a
 *    complete, usable site — the SVG map is the final state, not a fallback
 *    feel);
 * 2. viewport narrower than `MIN_SCENE_WIDTH` → never mount (small screens
 *    keep the crisp SVG and the battery);
 * 3. WebGL unavailable (jsdom, blocked GPU, headless without GL) → never mount;
 * 4. otherwise mount on idle time, so the scene never competes with first
 *    paint or hydration.
 *
 * While mounted, an IntersectionObserver pauses the render loop whenever the
 * frame scrolls out of view. This component is deliberately generic: it knows
 * nothing about the hero, it only knows when a scene may and may not run.
 */

const SecurityScene = dynamic(
  () => import('./security-scene').then((module) => ({ default: module.SecurityScene })),
  { ssr: false },
);

const MIN_SCENE_WIDTH = 620;

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      typeof window !== 'undefined' &&
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') !== null || canvas.getContext('webgl') !== null),
    );
  } catch {
    return false;
  }
}

export interface SceneFrameProps {
  /** The always-available fallback (server-rendered content). */
  children: ReactNode;
  className?: string;
}

export function SceneFrame({ children, className }: SceneFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(false);
  const [active, setActive] = useState(true);

  // Decide once, after hydration, whether the 3D scene should mount at all.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    if (window.innerWidth < MIN_SCENE_WIDTH) return;
    if (!webglAvailable()) return;

    let cancelled = false;
    const start = () => {
      if (!cancelled) setScene(true);
    };
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(start, { timeout: 1500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(handle);
      };
    }
    const timer = window.setTimeout(start, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Pause the render loop whenever the frame is off-screen.
  useEffect(() => {
    const node = containerRef.current;
    if (node === null || !scene || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setActive(entry.isIntersecting);
      },
      { threshold: 0.02 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [scene]);

  return (
    <div
      ref={containerRef}
      className={cn('vv-scene-frame', scene && 'is-live', className)}
      aria-hidden={scene ? true : undefined}
    >
      {scene ? <SecurityScene active={active} /> : children}
    </div>
  );
}
