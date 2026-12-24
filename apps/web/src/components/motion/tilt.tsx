'use client';

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { cn } from '@vunvault/lib';
import './motion.css';

/**
 * `Tilt` — a card wrapper adding two restrained pointer effects:
 * 1. a cursor-following brand spotlight (CSS custom properties, no re-renders);
 * 2. a subtle spring tilt (≤ a few degrees) with perspective.
 *
 * Inert on coarse pointers, under `prefers-reduced-motion`, and where
 * `matchMedia` is unavailable (jsdom) — children render and behave normally in
 * every environment. The wrapper adds no semantics; interactive children keep
 * their own focus rings and hit areas.
 */

export interface TiltProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt in degrees. Small on purpose. */
  max?: number;
  /** Disable the spotlight overlay (e.g. dark cards with their own glow). */
  spotlight?: boolean;
}

export function Tilt({ children, className, max = 3, spotlight = true }: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useRef(false);
  const reduceMotion = useRef(false);

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springRotateX = useSpring(rotateX, { stiffness: 160, damping: 18, mass: 0.4 });
  const springRotateY = useSpring(rotateY, { stiffness: 160, damping: 18, mass: 0.4 });

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      finePointer.current = fineQuery.matches;
      reduceMotion.current = reduceQuery.matches;
    };
    sync();
    fineQuery.addEventListener('change', sync);
    reduceQuery.addEventListener('change', sync);
    return () => {
      fineQuery.removeEventListener('change', sync);
      reduceQuery.removeEventListener('change', sync);
    };
  }, []);

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (node === null) return;
    const rect = node.getBoundingClientRect();
    // Spotlight position updates even when tilt is disabled: it is a glow,
    // not motion, and follows the pointer 1:1.
    node.style.setProperty(
      '--vv-mx',
      `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`,
    );
    node.style.setProperty(
      '--vv-my',
      `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`,
    );
    if (!finePointer.current || reduceMotion.current) return;
    rotateX.set((0.5 - (event.clientY - rect.top) / rect.height) * max * 2);
    rotateY.set(((event.clientX - rect.left) / rect.width - 0.5) * max * 2);
  }

  function handlePointerLeave() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <motion.div
      ref={ref}
      className={cn('vv-tilt', !spotlight && 'vv-tilt--plain', className)}
      style={{ rotateX: springRotateX, rotateY: springRotateY, transformPerspective: 900 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </motion.div>
  );
}
