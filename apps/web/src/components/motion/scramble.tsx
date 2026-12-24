'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * `Scramble` — the redesign's carefully controlled technical-text decode
 * (blueprint Part 5, D39).
 *
 * Semantics: the settled text is server-rendered and always the final DOM
 * state; the character shuffle that resolves into it is pure decoration that
 * runs only on the client, only when a `trigger` value CHANGES (never on
 * first mount — content must never wait for an animation), and only when the
 * environment allows it:
 * - `prefers-reduced-motion` → no shuffle, text swaps instantly;
 * - no `requestAnimationFrame` (jsdom) → no shuffle;
 * - unmount mid-decode → the frame loop is cancelled.
 *
 * Because the animation only ever resolves to the exact `text` it was given,
 * nothing here can imply live data or fake operations — pair it with
 * demonstrative copy, as the radar head label does.
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*<>/\\';

const canDecode = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (typeof window.requestAnimationFrame !== 'function') return false;
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  return true;
};

export interface ScrambleProps {
  /** The final, server-rendered text. The decode always resolves to exactly this. */
  text: string;
  /** Changing this value re-runs the decode (e.g. an active step index). */
  trigger?: string | number;
  className?: string;
}

export function Scramble({ text, trigger, className }: ScrambleProps) {
  const [display, setDisplay] = useState(text);
  const firstRun = useRef(true);

  useEffect(() => {
    // Never animate the very first paint — content must be readable at once.
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (!canDecode()) {
      setDisplay(text);
      return;
    }

    const totalFrames = 14; // ~230ms at 60fps; settles left-to-right.
    const settledAt = (frame: number) => Math.floor((frame / totalFrames) * text.length);

    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame += 1;
      const settled = settledAt(frame);
      let next = '';
      for (let i = 0; i < text.length; i += 1) {
        const ch = text.charAt(i); // noUncheckedIndexedAccess-safe
        // Spaces and separators stay put so word shapes read through the decode.
        if (ch === ' ' || ch === '—' || ch === '·') {
          next += ch;
          continue;
        }
        next += i < settled ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
      }
      setDisplay(next);
      if (frame < totalFrames) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, trigger]);

  return <span className={className}>{display}</span>;
}
