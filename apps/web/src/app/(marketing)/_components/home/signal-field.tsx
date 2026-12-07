'use client';

import { useEffect, useRef } from 'react';

/**
 * The exposure field — the homepage hero's cinematic visual.
 *
 * One canvas, one continuous particle story, driven entirely by the hero's
 * own scroll geometry (nothing is scroll-jacked; native scrolling scrubs it):
 *
 *   1. THE MASS (scrub 0 → ~0.3) — thousands of azure grains form an organic
 *      exposure mass beside the headline: layered trigonometric folds over a
 *      sphere, a cleave through one side, a slow rotation, a scan-line sweep
 *      and rare glints. It breathes; it never snaps.
 *   2. THE FLY-THROUGH (scrub ~0.3 → ~0.62) — the camera pushes into the
 *      mass: grains rush past the viewer with radial streaks, the field
 *      dissolves into bokeh dust, the hero copy parallaxes out above it.
 *   3. THE BEAM (scrub ~0.56 → 1) — the field re-condenses into a vertical
 *      scan column: hot azure core, deep falloff, and a warm amber pool at
 *      its base — the one place the tertiary accent burns.
 *
 * Colour is identity, straight from the logo fills: #44a6fa / #4693d1 azure
 * signal on the deep navy ground; amber #f2b23e only at the beam's base. The
 * artwork is illustrative — it is not live telemetry.
 *
 * Engineering contracts (mirrors `vault-morph.tsx`):
 *  - `prefers-reduced-motion`: one finished frame is painted and the loop
 *    never starts; no pointer parallax, no scroll scrub.
 *  - The render loop runs only while the hero intersects the viewport and the
 *    tab is visible.
 *  - Deterministic LCG grain set — identical every load, no hydration drift.
 *  - Sprites are pre-rendered radial gradients (no per-particle shadowBlur);
 *    DPR is clamped at 1.75; every listener and observer is torn down.
 */

interface Grain {
  /** seed position on the unit sphere */
  x: number;
  y: number;
  z: number;
  /** orbit phase for the constant internal swirl */
  phase: number;
  /** base radius factor of the render sprite */
  size: number;
  /** 0 = deep azure → 1 = hot core */
  heat: number;
  /** sparkle phase; `null` when the grain never glints */
  glint: number | null;
  /** a few grains carry the amber ember tint (beam base) */
  ember: boolean;
}

interface Dust {
  x: number;
  y: number;
  z: number;
  phase: number;
  size: number;
}

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);
const smooth = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function makeRng() {
  let seed = 0x2f6e2b1;
  return () => {
    seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return seed / 4_294_967_296;
  };
}

function makeGrains(count: number): Grain[] {
  const rand = makeRng();
  const grains: Grain[] = [];
  for (let i = 0; i < count; i += 1) {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    grains.push({
      x: s * Math.cos(theta),
      y: u,
      z: s * Math.sin(theta),
      phase: rand() * Math.PI * 2,
      size: 0.5 + rand() * 1.1,
      heat: Math.pow(rand(), 2.1),
      glint: rand() < 0.03 ? rand() * Math.PI * 2 : null,
      ember: rand() < 0.05,
    });
  }
  return grains;
}

function makeDust(count: number): Dust[] {
  const rand = makeRng();
  const dust: Dust[] = [];
  for (let i = 0; i < count; i += 1) {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const radius = 1.35 + rand() * 0.85;
    const s = Math.sqrt(1 - u * u);
    dust.push({
      x: s * Math.cos(theta) * radius,
      y: u * radius * 0.72,
      z: s * Math.sin(theta) * radius,
      phase: rand() * Math.PI * 2,
      size: 0.6 + rand() * 1.6,
    });
  }
  return dust;
}

/** Pre-rendered glow sprites — the bloom without the per-particle shadow cost. */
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

export function SignalField() {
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
    let scrub = 0;
    let pointerX = 0;
    let pointerY = 0;
    const eased = { x: 0, y: 0 };

    const spriteHot = makeSprite([133, 200, 255], 0.95);
    const spriteAzure = makeSprite([68, 166, 250], 0.5);
    const spriteDeep = makeSprite([52, 100, 158], 0.12);
    const spriteAmber = makeSprite([214, 183, 122], 0.58);
    if (spriteHot === null || spriteAzure === null || spriteDeep === null || spriteAmber === null) {
      return;
    }

    // Field density follows the viewport once, at mount.
    const initial = canvas.getBoundingClientRect();
    const narrow = initial.width > 0 && initial.width < 768;
    const grains = makeGrains(narrow ? 840 : 1680);
    const dust = makeDust(narrow ? 150 : 250);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const readScrub = () => {
      const rect = section.getBoundingClientRect();
      const track = rect.height - window.innerHeight;
      scrub = track > 0 ? clamp01(-rect.top / track) : 0;
    };

    const onPointer = (event: PointerEvent) => {
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.2;
      pointerY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 0.14;
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    const onScroll = () => {
      if (!running) sync();
    };

    const drawGrain = (
      sprite: HTMLCanvasElement,
      x: number,
      y: number,
      radius: number,
      alpha: number,
    ) => {
      if (alpha <= 0.012 || radius <= 0.2) return;
      ctx.globalAlpha = Math.min(alpha, 0.9);
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    };

    const paint = (t: number, px: number, py: number) => {
      ctx.clearRect(0, 0, width, height);
      const small = width < 768;

      // Phase mix — pure functions of the scrub, so reverse scroll reverses.
      // The mass holds deep into the dive (it must FILL the frame as the
      // camera passes through it) and only then dissolves into the beam.
      const flyP = smooth(0.28, 0.58, scrub);
      const beamP = smooth(0.58, 0.95, scrub);
      const massHold = 1 - smooth(0.55, 0.85, scrub);
      const approach = smooth(0, 0.3, scrub); // gentle condensation as the dive begins

      const scale = Math.min(width, height) * (small ? 0.3 : 0.335);
      const restX = width * (small ? 0.5 : 0.69);
      const restY = height * (small ? 0.34 : 0.46);
      const camX = lerp(restX, width * 0.5, flyP);
      const camY = lerp(restY, height * 0.42, flyP);

      const rotation = t * 0.055 + scrub * 0.8;
      const tilt = -0.16 + py + scrub * 0.2;
      const focal = 2.7;

      // Ambient dust — the bokeh field, alive in every phase.
      const dustBoost = 1 + flyP * 0.9;
      const dustRot = rotation * 0.4;
      const dustCos = Math.cos(dustRot);
      const dustSin = Math.sin(dustRot);
      for (const d of dust) {
        const bobX = Math.sin(t * 0.12 + d.phase) * 0.03;
        const expand = 1 + flyP * 2.4;
        const x = lerp(d.x * 1.12 + bobX, d.x * expand, flyP);
        const y = lerp(d.y, d.y * expand * 0.9 + 0.1, flyP);
        const rx = x * dustCos - d.z * dustSin;
        const rz = x * dustSin + d.z * dustCos;
        const depth = focal / (focal - rz * 0.6);
        const cx = width * 0.5 + (rx + px) * scale * 0.62 * depth;
        const cy = height * 0.5 + (y + py) * scale * 0.62 * depth;
        const alpha = (0.05 + d.size * 0.05) * dustBoost * (1 - beamP * 0.4);
        drawGrain(
          d.size > 1.7 ? spriteAzure : spriteDeep,
          cx,
          cy,
          d.size * (0.9 + flyP * 1.5),
          alpha,
        );
      }

      if (massHold > 0.01) {
        // --- THE MASS ---------------------------------------------
        const scanY = ((t * 0.16) % 1) * 2.2 - 1.1; // scan sweep over the mass
        type Projected = {
          x: number;
          y: number;
          z: number;
          r: number;
          a: number;
          sprite: HTMLCanvasElement;
        };
        const projected: Projected[] = [];
        const shieldReveal = reduced ? 1 : smooth(0.45, 2.15, t);

        const massScale = scale * (1 + approach * 0.08) * (1 + flyP * flyP * 6.5);
        for (const g of grains) {
          // Organic folds: layered trig displacement over the sphere.
          const folds =
            1 +
            0.085 * Math.sin(g.x * 5.2 + g.y * 3.1) +
            0.055 * Math.cos(g.y * 7.4 - g.z * 4.6) +
            0.04 * Math.sin(g.z * 9.1 + 2.2);
          // The cleave — a soft cut through one hemisphere.
          const cleft = Math.exp(-Math.pow(g.x * 5.2, 2)) * 0.22;
          const swirl = reduced ? 0 : Math.sin(t * 0.9 + g.phase) * 0.016;
          const organicX = g.x * (1 - cleft) * folds * (1 + 0.1 * Math.sin(g.y * 5));
          const organicY = g.y * folds * 1.14;
          const organicZ = g.z * (1 - cleft) * folds;

          // The particle mass resolves into a sculpted security shield.
          // Its shoulders stay broad while the lower field tapers to a point;
          // depth gives the emblem a machined, three-dimensional profile.
                    const shieldT = clamp01((g.y + 1) / 1.72);
          const shieldWidth = 0.035 + 0.82 * Math.pow(shieldT, 0.72);
          const shieldX = g.x * shieldWidth;
          const shieldY = g.y * 1.12;
          const shieldZ = g.z * (0.28 + shieldWidth * 0.38);
          const ox = lerp(organicX, shieldX, shieldReveal);
          const oy = lerp(organicY, shieldY, shieldReveal);
          const oz = lerp(organicZ, shieldZ, shieldReveal);
          const spin = rotation + g.y * 0.35 + swirl;
          const cosY = Math.cos(spin);
          const sinY = Math.sin(spin);
          const rx = ox * cosY - oz * sinY;
          const rz = ox * sinY + oz * cosY;
          const cosX = Math.cos(tilt);
          const sinX = Math.sin(tilt);
          const ry = oy * cosX - rz * sinX;
          const rz2 = oy * sinX + rz * cosX;
          const depth = focal / (focal - rz2 * 0.62);
          const cx = camX + (rx + px * 0.5) * massScale * depth;
          const cy = camY + (ry + py * 0.5) * massScale * depth;

          // Scan-line sweep: grains near the band brighten and grow.
          const scanBand = Math.exp(-Math.pow((oy - scanY) * 4.5, 2));
          const glint =
            g.glint === null ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.6 + g.glint)), 12) * 1.4;
          const heat = clamp01(g.heat + scanBand * 0.5 + glint);
          const alpha =
            massHold *
            (0.16 + g.heat * 0.4) *
            (0.55 + depth * 0.5) *
            (1 + scanBand * 0.8) *
            (1 + flyP * 1.15); // grains brighten as they rush past the camera
          projected.push({
            x: cx,
            y: cy,
            z: rz2,
            r:
              g.size *
              (0.85 + depth * 0.8) *
              (1 + scanBand * 0.45 + glint * 0.7) *
              massScale *
              0.013,
            a: alpha * (1 + glint * 0.8),
            sprite: heat > 0.62 ? spriteHot : heat > 0.26 ? spriteAzure : spriteDeep,
          });
        }
        projected.sort((a, b) => a.z - b.z);

        // Precision-cut shield perimeter and orbital telemetry rings.
        // These are ornamental brand geometry, not a live security readout.
        if (shieldReveal > 0.72 && flyP < 0.42) {
          const emblemAlpha = (shieldReveal - 0.72) * 0.34 * massHold;
          ctx.save();
          ctx.translate(camX, camY);
          ctx.rotate(tilt * 0.35);
          ctx.globalAlpha = emblemAlpha;
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(133, 195, 255, 0.8)';
          ctx.setLineDash([3, 8]);
          ctx.beginPath();
          ctx.moveTo(0, -massScale * 0.73);
          ctx.bezierCurveTo(massScale * 0.42, -massScale * 0.72, massScale * 0.69, -massScale * 0.56, massScale * 0.68, -massScale * 0.22);
          ctx.lineTo(massScale * 0.56, massScale * 0.36);
          ctx.quadraticCurveTo(massScale * 0.4, massScale * 0.68, 0, massScale * 0.88);
          ctx.quadraticCurveTo(-massScale * 0.4, massScale * 0.68, -massScale * 0.56, massScale * 0.36);
          ctx.lineTo(-massScale * 0.68, -massScale * 0.22);
          ctx.bezierCurveTo(-massScale * 0.69, -massScale * 0.56, -massScale * 0.42, -massScale * 0.72, 0, -massScale * 0.73);
          ctx.stroke();
          ctx.setLineDash([1, 12]);
          ctx.beginPath();
          ctx.ellipse(0, 0, massScale * 0.94, massScale * 0.34, -0.28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (const p of projected) drawGrain(p.sprite, p.x, p.y, p.r, p.a);

        // The scan band — one soft gradient stroke across the mass.
        if (!reduced && massHold > 0.25 && flyP < 0.75) {
          const bandY = camY + scanY * massScale * 0.52;
          const bandAlpha = 0.1 * massHold * (1 - flyP * 1.3);
          if (bandAlpha > 0.004) {
            const band = ctx.createLinearGradient(
              camX - massScale * 0.6,
              0,
              camX + massScale * 0.8,
              0,
            );
            band.addColorStop(0, 'rgba(133, 195, 255, 0)');
            band.addColorStop(0.5, `rgba(133, 195, 255, ${Math.max(0, bandAlpha)})`);
            band.addColorStop(1, 'rgba(133, 195, 255, 0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = band;
            ctx.fillRect(camX - massScale * 0.6, bandY - 1, massScale * 1.4, 2.2);
          }
        }

        // Fly-through streaks — radial motion blur past the camera.
        if (flyP > 0.06) {
          const streak = flyP * flyP;
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1;
          for (let i = 0; i < projected.length; i += 2) {
            const p = projected[i] as Projected;
            const dx = p.x - camX;
            const dy = p.y - camY;
            const mag = Math.hypot(dx, dy) || 1;
            const len = 8 + streak * 90;
            ctx.strokeStyle = `rgba(133, 195, 255, ${Math.max(0, 0.9 * streak * p.a)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - (dx / mag) * len, p.y - (dy / mag) * len);
            ctx.stroke();
          }
        }
      }

      if (beamP > 0.01) {
        // --- THE BEAM ---------------------------------------------
        const beamX = width * (small ? 0.5 : 0.6);
        const top = height * 0.06;
        const base = height * 0.86;
        const core = ctx.createLinearGradient(0, top, 0, base);
        core.addColorStop(0, 'rgba(133, 195, 255, 0)');
        core.addColorStop(0.18, `rgba(133, 195, 255, ${0.46 * beamP})`);
        core.addColorStop(0.7, `rgba(68, 166, 250, ${0.4 * beamP})`);
        core.addColorStop(1, `rgba(70, 147, 209, ${0.2 * beamP})`);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = core;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(beamX, top);
        ctx.lineTo(beamX, base);
        ctx.stroke();
        // Soft column halo.
        const halo = ctx.createLinearGradient(beamX - 46, 0, beamX + 46, 0);
        halo.addColorStop(0, 'rgba(68, 166, 250, 0)');
        halo.addColorStop(0.5, `rgba(68, 166, 250, ${0.15 * beamP})`);
        halo.addColorStop(1, 'rgba(68, 166, 250, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(beamX - 46, top, 92, base - top);
        // The amber pool at the base — the one warm note, scaled to the stage.
        const poolScale = Math.min(width, height);
        drawGrain(spriteAmber, beamX, base, poolScale * (0.05 + beamP * 0.04), 0.42 * beamP);
        drawGrain(spriteAmber, beamX, base + 6, poolScale * 0.115 * beamP, 0.2 * beamP);

        // Grains condensing into the column.
        const risers = Math.floor(grains.length * beamP * 0.7);
        for (let i = 0; i < risers; i += 1) {
          const g = grains[(i * 7 + 3) % grains.length] as Grain;
          const seedY = (i / Math.max(risers, 1)) * 2 - 1;
          const y = lerp(height * (0.2 + g.heat * 0.5), lerp(base, top, (seedY + 1) * 0.5), beamP);
          const jitterX = Math.sin(g.phase * 3 + seedY * 9 + t * 0.4) * (1 - beamP) * 60;
          const x = beamX + jitterX + Math.sin(g.phase) * (1 - beamP) * 40;
          const flow = (t * 0.05 + g.phase) % (Math.PI * 2);
          const alpha = 0.1 + g.heat * 0.3 * beamP + Math.sin(flow) * 0.05 * beamP;
          const sprite = g.ember ? spriteAmber : g.heat > 0.55 ? spriteHot : spriteAzure;
          drawGrain(sprite, x, y, g.size * (0.7 + beamP * 0.8), clamp01(alpha));
        }
      }

      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = Math.min((now - lastPaint) / 1000, 0.05);
      lastPaint = now;
      time += dt;
      eased.x += (pointerX - eased.x) * 0.05;
      eased.y += (pointerY - eased.y) * 0.05;
      readScrub();
      paint(time, eased.x, eased.y);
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
      // The finished still: the mass, fully formed. No loop, no listeners.
      resize();
      scrub = 0;
      paint(2.2, 0, 0);
      const observer = new ResizeObserver(() => {
        resize();
        paint(2.2, 0, 0);
      });
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { rootMargin: '12% 0px' },
    );
    io.observe(section);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', sync);

    resize();
    readScrub();
    inView = true;
    running = true;
    raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return <canvas ref={canvasRef} className="vv-signal-canvas" aria-hidden="true" />;
}
