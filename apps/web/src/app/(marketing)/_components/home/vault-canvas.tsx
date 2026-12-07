'use client';

import { useEffect, useRef } from 'react';
import '../../_styles/design-system.css';

/**
 * The vault lattice — the homepage's one visual effect.
 *
 * A geodesic wireframe vault, projected with real 3D mathematics onto a 2D
 * canvas: a frequency-2 icosphere shell, an inner counter-rotating shell, a
 * vault dial of tick marks and a sparse depth field of dust. Depth sorts
 * every stroke — nearer edges are brighter and thicker, far edges dissolve
 * into the ground — so the scene reads as a lit volume, not a flat diagram.
 *
 * Deliberately dependency-free: no WebGL bundle, no Three.js. The projection
 * math is ~120 edges and ~90 particles per frame, which animates at 60fps on
 * integrated graphics and still paints a complete still on a phone.
 *
 * Interaction is a slow parallax only (the pointer shifts the camera target a
 * few degrees, lerped) — nothing follows the cursor, nothing tilts.
 *
 * Accessibility and performance contracts:
 *  - `prefers-reduced-motion`: one finished frame is painted and the loop
 *    never starts (the canvas is `aria-hidden`; the hero copy is the content).
 *  - `document.hidden` pauses the loop; visibility resumes it.
 *  - The render loop tears down on unmount; DPR is clamped at 2.
 */

const AZURE_R = 68;
const AZURE_G = 166;
const AZURE_B = 250;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** A projected point in canvas space (carries its depth for sorting). */
type Projected = Vec3;

interface Edge {
  a: Vec3;
  b: Vec3;
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/** Frequency-2 geodesic polyhedron built from an icosahedron. */
function buildLattice(): { vertices: Vec3[]; edges: Edge[] } {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const base: Vec3[] = [
    { x: -1, y: PHI, z: 0 },
    { x: 1, y: PHI, z: 0 },
    { x: -1, y: -PHI, z: 0 },
    { x: 1, y: -PHI, z: 0 },
    { x: 0, y: -1, z: PHI },
    { x: 0, y: 1, z: PHI },
    { x: 0, y: -1, z: -PHI },
    { x: 0, y: 1, z: -PHI },
    { x: PHI, y: 0, z: -1 },
    { x: PHI, y: 0, z: 1 },
    { x: -PHI, y: 0, z: -1 },
    { x: -PHI, y: 0, z: 1 },
  ].map(normalize);

  // The icosahedron's 20 faces, each a triple of base-vertex indices.
  const faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  // Subdivide once: every face becomes four. Vertices are keyed by their
  // fixed-point coordinates so shared midpoints collapse into one node.
  const vertices: Vec3[] = [];
  const keyOf = new Map<string, number>();
  const node = (v: Vec3): number => {
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    const existing = keyOf.get(key);
    if (existing !== undefined) return existing;
    const index = vertices.length;
    vertices.push(normalize(v));
    keyOf.set(key, index);
    return index;
  };

  const edgeKeys = new Set<string>();
  const edges: Edge[] = [];
  const connect = (a: number, b: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ a: vertices[a] as Vec3, b: vertices[b] as Vec3 });
  };

  for (const [i, j, k] of faces) {
    // The face table only names indices inside `base`, so the lookups are
    // tuple-bounded; `noUncheckedIndexedAccess` just needs the assertion.
    const a = base[i] as Vec3;
    const b = base[j] as Vec3;
    const c = base[k] as Vec3;
    const ab = node(normalize({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }));
    const bc = node(normalize({ x: (b.x + c.x) / 2, y: (b.y + c.y) / 2, z: (b.z + c.z) / 2 }));
    const ca = node(normalize({ x: (c.x + a.x) / 2, y: (c.y + a.y) / 2, z: (c.z + a.z) / 2 }));
    const outer = [node(a), node(b), node(c)];
    connect(outer[0] as number, ab);
    connect(outer[1] as number, ab);
    connect(outer[1] as number, bc);
    connect(outer[2] as number, bc);
    connect(outer[2] as number, ca);
    connect(outer[0] as number, ca);
    connect(ab, bc);
    connect(bc, ca);
    connect(ca, ab);
  }

  return { vertices, edges };
}

interface Dust {
  pos: Vec3;
  phase: number;
  speed: number;
}

function buildDust(count: number): Dust[] {
  const dust: Dust[] = [];
  let seed = 7;
  const rand = () => {
    // Deterministic LCG so the field is identical on every load and in tests.
    seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return seed / 4_294_967_296;
  };
  for (let i = 0; i < count; i += 1) {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const radius = 1.18 + rand() * 0.34;
    const s = Math.sqrt(1 - u * u);
    dust.push({
      pos: { x: s * Math.cos(theta) * radius, y: u * radius, z: s * Math.sin(theta) * radius },
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 0.6,
    });
  }
  return dust;
}

function rotate(v: Vec3, ry: number, rx: number): Vec3 {
  // Y-axis then X-axis rotation, camera-space.
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = v.x * cosY - v.z * sinY;
  const z1 = v.x * sinY + v.z * cosY;
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = v.y * cosX - z1 * sinX;
  const z2 = v.y * sinX + z1 * cosX;
  return { x: x1, y: y2, z: z2 };
}

export function VaultCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lattice = buildLattice();
    const isSmall = canvas.clientWidth > 0 && canvas.clientWidth < 720;
    const dust = buildDust(isSmall ? 54 : 96);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let running = !reduced;
    let time = 0;
    let lastPaint = performance.now();
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };

    const onVisibility = () => {
      running = !reduced && !document.hidden;
      if (running) {
        lastPaint = performance.now();
        raf = requestAnimationFrame(frame);
      } else {
        cancelAnimationFrame(raf);
      }
    };

    const paint = (t: number, px: number, py: number) => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      // The vault sits above optical centre so the copy owns the lower third.
      const cy = height * 0.42;
      const scale = Math.min(width, height) * 0.335;
      const focal = 2.6;

      const ry = t * 0.055 + px * 0.1;
      const rx = 0.32 + py * 0.07 + Math.sin(t * 0.09) * 0.015;

      const project = (v: Vec3): Projected => {
        const r = rotate(v, ry, rx);
        const depth = focal / (focal - r.z);
        return { x: cx + r.x * scale * depth, y: cy + r.y * scale * depth, z: r.z };
      };

      // Dust field — far layer first, painter's order.
      for (const d of dust) {
        const drift = { ...d.pos };
        drift.y += Math.sin(t * 0.25 * d.speed + d.phase) * 0.012;
        const p = project(drift);
        if (p.z > focal - 0.2) continue;
        const depth = (p.z + 1.6) / 3.2; // 0 far → 1 near
        const alpha = 0.05 + depth * 0.3;
        ctx.fillStyle = `rgba(${AZURE_R}, ${AZURE_G}, ${AZURE_B}, ${alpha.toFixed(3)})`;
        const size = depth > 0.72 ? 1.6 : 1;
        ctx.fillRect(p.x, p.y, size, size);
      }

      // Vault dial — a ring of surveying ticks around the lattice.
      const dialTicks = 72;
      const dialR = scale * 1.52;
      const dialSpin = -t * 0.02;
      ctx.lineWidth = 1;
      for (let i = 0; i < dialTicks; i += 1) {
        const a = (i / dialTicks) * Math.PI * 2 + dialSpin;
        const major = i % 6 === 0;
        const r0 = dialR;
        const r1 = dialR + (major ? 12 : 6);
        const sx = cx + Math.cos(a) * r0;
        const sy = cy + Math.sin(a) * r0 * 0.92; // slight ellipse: a dial in perspective
        const ex = cx + Math.cos(a) * r1;
        const ey = cy + Math.sin(a) * r1 * 0.92;
        const depth = Math.sin(a) * 0.5 + 0.5;
        ctx.strokeStyle = `rgba(${AZURE_R}, ${AZURE_G}, ${AZURE_B}, ${(0.05 + depth * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Outer shell edges, depth-sorted far → near.
      const projected = lattice.vertices.map(project);
      const indexByVertex = new Map<Vec3, number>();
      lattice.vertices.forEach((v, i) => indexByVertex.set(v, i));
      const segments = lattice.edges
        .map((edge) => {
          const ai = indexByVertex.get(edge.a) ?? 0;
          const bi = indexByVertex.get(edge.b) ?? 0;
          const pa = projected[ai] as Projected;
          const pb = projected[bi] as Projected;
          return { a: pa, b: pb, z: (pa.z + pb.z) / 2 };
        })
        .sort((m, n) => m.z - n.z);

      for (const seg of segments) {
        const depth = (seg.z + 1) / 2; // 0 far → 1 near
        const alpha = 0.05 + Math.pow(depth, 1.6) * 0.42;
        ctx.strokeStyle = `rgba(${AZURE_R}, ${AZURE_G}, ${AZURE_B}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.6 + depth * 1.1;
        ctx.beginPath();
        ctx.moveTo(seg.a.x, seg.a.y);
        ctx.lineTo(seg.b.x, seg.b.y);
        ctx.stroke();
      }

      // Nodes — the vault's bolts.
      for (const p of projected) {
        const depth = (p.z + 1) / 2;
        const alpha = 0.1 + Math.pow(depth, 1.8) * 0.85;
        const r = 0.8 + depth * 1.7;
        ctx.fillStyle = `rgba(${AZURE_R + 30}, ${AZURE_G + 30}, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner shell — counter-rotating core, fainter.
      const coreScale = scale * 0.52;
      const coreRy = -t * 0.08 + px * 0.06;
      ctx.strokeStyle = `rgba(${AZURE_R}, ${AZURE_G}, ${AZURE_B}, 0.14)`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let i = 0; i <= 64; i += 1) {
        const a = (i / 64) * Math.PI * 2;
        const v = rotate({ x: Math.cos(a), y: 0, z: Math.sin(a) }, coreRy, rx + Math.sin(t * 0.11) * 0.12);
        const depth = focal / (focal - v.z * 1.0);
        const x = cx + v.x * coreScale * depth;
        const y = cy + v.y * coreScale * depth;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const coreV = rotate({ x: 0, y: 1, z: 0 }, coreRy, rx);
      ctx.strokeStyle = `rgba(${AZURE_R}, ${AZURE_G}, ${AZURE_B}, 0.18)`;
      ctx.beginPath();
      ctx.moveTo(cx - coreV.x * coreScale, cy - coreV.y * coreScale);
      ctx.lineTo(cx + coreV.x * coreScale, cy + coreV.y * coreScale);
      ctx.stroke();
    };

    const frame = (now: number) => {
      const dt = Math.min((now - lastPaint) / 1000, 0.05);
      lastPaint = now;
      time += dt;
      eased.x += (pointer.x - eased.x) * 0.045;
      eased.y += (pointer.y - eased.y) * 0.045;
      paint(time, eased.x, eased.y);
      if (running) raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      // The finished frame, once. No loop, no pointer listeners.
      paint(2.4, 0, 0);
      return () => undefined;
    }

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    const observer = new ResizeObserver(() => {
      resize();
      if (!running) paint(time, eased.x, eased.y);
    });
    observer.observe(canvas);

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="gx-hero-canvas" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
