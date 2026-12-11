'use client';

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { cn } from '@vunvault/lib';

/**
 * `Magnetic` — a subtle pointer-follow nudge for primary CTAs. A spring, not a
 * chase: the child shifts a few pixels toward the cursor and springs back on
 * leave. Inert on coarse pointers (touch), under `prefers-reduced-motion`, and
 * where `matchMedia` is unavailable (jsdom). Renders children as-is otherwise:
 * keyboard focus, semantics and hit area belong to the child element.
 */

export interface MagneticProps {
  children: ReactNode;
  className?: string;
  /** Maximum offset in px. Keep small — this is a nudge, not a drag. */
  strength?: number;
}

export function Magnetic({ children, className, strength = 8 }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const finePointer = useRef(false);
  const reduceMotion = useRef(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 200, damping: 16, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 200, damping: 16, mass: 0.35 });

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

  function handlePointerMove(event: ReactPointerEvent<HTMLSpanElement>) {
    const node = ref.current;
    if (node === null || !finePointer.current || reduceMotion.current) return;
    const rect = node.getBoundingClientRect();
    x.set(((event.clientX - rect.left) / rect.width - 0.5) * strength * 2);
    y.set(((event.clientY - rect.top) / rect.height - 0.5) * strength * 2);
  }

  function handlePointerLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.span
      ref={ref}
      className={cn('inline-flex', className)}
      style={{ x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </motion.span>
  );
}
