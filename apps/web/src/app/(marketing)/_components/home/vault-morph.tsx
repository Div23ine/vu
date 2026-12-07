'use client';

import { useEffect, useRef } from 'react';

/**
 * The vault morph — the contact scene's closing visual.
 *
 * A slow, continuous particle morph behind the contact channels, in the
 * reference video's closing language: the same azure grains drift between a
 * vault ring (torus), a sphere with a dense core, and twin lobes — about one
 * formation change every four seconds, always flowing, never snapping. A few
 * embers carry the amber tint that the hero's beam base lit.
 *
 * Illustrative artwork, not live data. Same engineering contracts as
 * `signal-field.tsx`: reduced motion paints one finished frame and stops;
 * the loop runs only while the section is on screen and the tab visible;
 * deterministic LCG field; pre-rendered sprites; full teardown.
 */

interface Mote {
  /** torus parameters */
  u: number; // around the ring
  v: number; // around the tube
  phase: number;
  size: number;
  heat: number;
  ember: boolean;
}

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

function makeRng() {
  let seed = 0x5eed1a7;
  return () => {
    seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return seed / 4_294_967_296;
  };
}

function makeMotes(count: number): Mote[] {
  const rand = makeRng();
  const motes: Mote[] = [];
  for (let i = 0; i < count; i += 1) {
    motes.push({
      u: rand() * Math.PI * 2,
      v: rand() * Math.PI * 2,
      phase: rand() * Math.PI * 2,
      size: 0.5 + rand() * 1.0,
      heat: Math.pow(rand(), 2.0),
      ember: rand() < 0.035,
    });
  }
  return motes;
}

function makeSprite(rgb: [number, number, number], coreWhite: number, size = 64) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  if (ctx === null) return null;
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  const [r, g, b] = rgb;
  if (coreWhite > 0) gradient.addColorStop(0, `rgba(255, 255, 255, ${coreWhite})`);
  gradient.addColorStop(Math.min(0.9, 0.16 + coreWhite), `rgba(${r}, ${g}, ${b}, 0.85)`);
  gradient.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.28)`);
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

export function VaultMorph() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;

    const section = canvas.closest('section');
    if (section === null) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let time = 0;
    let lastPaint = performance.now();
    let running = false;
    let inView = false;

    const initial = canvas.getBoundingClientRect();
    const small = initial.width > 0 && initial.width < 768;
    const motes = makeMotes(small ? 300 : 640);

    const spriteHot = makeSprite([133, 200, 255], 0.95);
    const spriteAzure = makeSprite([68, 166, 250], 0.5);
    const spriteDeep = makeSprite([52, 100, 158], 0.12);
    const spriteAmber = makeSprite([242, 178, 62], 0.6);
    if (spriteHot === null || spriteAzure === null || spriteDeep === null || spriteAmber === null) {
      return;
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawMote = (
      sprite: HTMLCanvasElement,
      x: number,
      y: number,
      radius: number,
      alpha: number,
    ) => {
      if (alpha <= 0.012 || radius <= 0.2) return;
      ctx.globalAlpha = Math.min(alpha, 0.85);
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    };

    const paint = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.44;
      const scale = Math.min(width, height) * 0.36;

      // Formation mixer — one slow breath: ring → sphere → twin lobes → ring.
      const cycle = reduced ? 0 : t * 0.14;
      const wave = Math.sin(cycle);
      const wRing = clamp01(0.5 - wave * 0.7);
      const wSphere = clamp01(0.5 - Math.abs(wave) * 0.9) * (wave < 0 ? 1 : 0.35);
      const wLobes = clamp01(0.5 + wave * 0.7);
      const total = wRing + wSphere + wLobes || 1;
      const kRing = wRing / total;
      const kSphere = wSphere / total;
      const kLobes = wLobes / total;

      const spin = t * 0.16;
      const cosS = Math.cos(spin);
      const sinS = Math.sin(spin);
      const focal = 3.1;

      type Projected = {
        x: number;
        y: number;
        z: number;
        r: number;
        a: number;
        sprite: HTMLCanvasElement;
      };
      const projected: Projected[] = [];

      for (const m of motes) {
        // Surface flow: each mote drifts along its tube over time.
        const v = m.v + (reduced ? 0 : t * 0.22 + Math.sin(t * 0.4 + m.phase) * 0.1);
        const cosU = Math.cos(m.u + spin * 0.4);
        const sinU = Math.sin(m.u + spin * 0.4);
        const cosV = Math.cos(v);
        const sinV = Math.sin(v);

        // Ring (torus, R = 1, tube r = 0.36)
        const ringX = (1 + 0.36 * cosV) * cosU;
        const ringY = 0.36 * sinV;
        const ringZ = (1 + 0.36 * cosV) * sinU;

        // Sphere with a dense core
        const sphereX = cosV * Math.cos(m.u) * 0.82;
        const sphereY = sinV * 0.82;
        const sphereZ = cosV * sinU * 0.82;

        // Twin lobes
        const lobeSide = cosU >= 0 ? 1 : -1;
        const rLocal = 0.62;
        const lobeX = lobeSide * (0.52 + rLocal * 0.5 * (cosV + 1) * 0.5);
        const lobeY = sinV * rLocal;
        const lobeZ = sinU * rLocal * 0.8;

        const ox = ringX * kRing + sphereX * kSphere + lobeX * kLobes;
        const oy = ringY * kRing + sphereY * kSphere + lobeY * kLobes;
        const oz = ringZ * kRing + sphereZ * kSphere + lobeZ * kLobes;

        const rx = ox * cosS - oz * sinS;
        const rz = ox * sinS + oz * cosS;
        const ry = oy;
        const depth = focal / (focal - rz * 0.55);
        const x = cx + rx * scale * depth;
        const y = cy + ry * scale * depth * 0.92;

        const glint = Math.pow(Math.max(0, Math.sin(t * 1.1 + m.phase)), 14) * 1.2;
        const heat = clamp01(m.heat + glint);
        const alpha = (0.08 + m.heat * 0.34) * (0.5 + depth * 0.45);
        projected.push({
          x,
          y,
          z: rz,
          r: m.size * (0.8 + depth * 0.7) * (1 + glint * 0.6) * scale * 0.016,
          a: alpha,
          sprite: m.ember
            ? spriteAmber
            : heat > 0.62
              ? spriteHot
              : heat > 0.24
                ? spriteAzure
                : spriteDeep,
        });
      }

      projected.sort((a, b) => a.z - b.z);
      for (const p of projected) drawMote(p.sprite, p.x, p.y, p.r, p.a);

      // A quiet core glow so the formation reads as a lit volume.
      drawMote(spriteAzure, cx, cy, scale * 0.5, 0.1);
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = Math.min((now - lastPaint) / 1000, 0.05);
      lastPaint = now;
      time += dt;
      paint(time);
      if (running) raf = requestAnimationFrame(frame);
    };

    const sync = () => {
      const shouldRun = !document.hidden && inView;
      if (shouldRun && !running) {
        running = true;
        lastPaint = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    if (reduced) {
      resize();
      paint(1.4); // the ring, finished — a complete composition at rest
      const observer = new ResizeObserver(() => {
        resize();
        paint(1.4);
      });
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { rootMargin: '8% 0px' },
    );
    io.observe(section);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener('visibilitychange', sync);

    resize();
    inView = true;
    running = true;
    raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return <canvas ref={canvasRef} className="vv-morph-canvas" aria-hidden="true" />;
}
