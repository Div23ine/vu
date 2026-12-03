'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The hero's Live Attack Surface — interactive edition.
 *
 * Server markup is the original SVG (same nodes, links, labels and accessible
 * name as `NetworkMap`); after hydration the component upgrades to a canvas
 * simulation when the browser can actually run it:
 *
 * - the six named operator nodes keep their positions, tiers and labels;
 *   a scatter of unnamed sensor nodes fills the field;
 * - signal pulses patrol the links; node halos breathe out of phase;
 * - the visitor's pointer is a sensor: nodes near it brighten and lean a few
 *   pixels toward it, and links that cross its radius glow brighter —
 *   mouse-responsive, but never draggable, never layout-shifting.
 *
 * The upgrade is skipped entirely when `prefers-reduced-motion` is set, when
 * 2D canvas is unavailable (jsdom), or when the panel is off-screen — the
 * static SVG remains, and the animation loop pauses whenever the panel leaves
 * the viewport or the tab hides. One `requestAnimationFrame` chain drives
 * everything; every observer is cleaned up on unmount.
 *
 * ARTWORK, not UI chrome: like `network-map.tsx` before it, the fill/stroke
 * literals below are the illustration's own palette and stay confined here.
 */

interface Node2D {
  /** Normalised coordinates, 0..1 of the stage. */
  nx: number;
  ny: number;
  radius: number;
  label?: string;
  tier: 'edge' | 'data';
  phase: number;
  /** Current eased displacement toward the pointer. */
  lean: { x: number; y: number };
}

interface Link2D {
  a: number;
  b: number;
  dashed: boolean;
}

interface Pulse {
  link: number;
  t: number;
  speed: number;
}

/** Deterministic small PRNG so background scatter is stable per session. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = {
  edgeCore: '#67e8f9',
  edgeDeep: '#0891b2',
  edgeHalo: 'rgba(34, 211, 238, 0.10)',
  dataCore: '#34d399',
  dataHalo: 'rgba(52, 211, 153, 0.10)',
  linkA: 'rgba(34, 211, 238, 0.15)',
  linkB: 'rgba(34, 211, 238, 0.6)',
  label: '#93a2b5',
  pulse: '#6fb6ff',
  pointerGlow: 'rgba(111, 182, 255, 0.5)',
};

/** The six operator nodes from the original illustration, normalised. */
const NAMED_NODES: Node2D[] = [
  {
    nx: 150 / 900,
    ny: 90 / 420,
    radius: 11,
    label: 'API Gateway',
    tier: 'edge',
    phase: 0,
    lean: { x: 0, y: 0 },
  },
  {
    nx: 330 / 900,
    ny: 150 / 420,
    radius: 10,
    label: 'Core K8s',
    tier: 'edge',
    phase: 0.9,
    lean: { x: 0, y: 0 },
  },
  {
    nx: 520 / 900,
    ny: 80 / 420,
    radius: 10,
    label: 'Identity',
    tier: 'edge',
    phase: 1.7,
    lean: { x: 0, y: 0 },
  },
  {
    nx: 740 / 900,
    ny: 140 / 420,
    radius: 9,
    label: 'Edge CDN',
    tier: 'edge',
    phase: 2.4,
    lean: { x: 0, y: 0 },
  },
  {
    nx: 300 / 900,
    ny: 300 / 420,
    radius: 9,
    label: 'DB Replica',
    tier: 'data',
    phase: 3.1,
    lean: { x: 0, y: 0 },
  },
  {
    nx: 620 / 900,
    ny: 320 / 420,
    radius: 9,
    label: 'Backup Vault',
    tier: 'data',
    phase: 3.9,
    lean: { x: 0, y: 0 },
  },
];

/** The ten patrol links from the original illustration (indices into the node array). */
const NAMED_LINKS: Link2D[] = [
  { a: 0, b: 1, dashed: false },
  { a: 1, b: 2, dashed: false },
  { a: 2, b: 3, dashed: false },
  { a: 0, b: 4, dashed: false },
  { a: 1, b: 4, dashed: false },
  { a: 2, b: 5, dashed: false },
  { a: 4, b: 5, dashed: false },
  { a: 3, b: 5, dashed: false },
  { a: 3, b: 2, dashed: true },
  { a: 0, b: 2, dashed: true },
];

function buildBackgroundNodes(count: number, rand: () => number): Node2D[] {
  const nodes: Node2D[] = [];
  let guard = 0;
  while (nodes.length < count && guard < count * 20) {
    guard += 1;
    const nx = 0.04 + rand() * 0.92;
    const ny = 0.08 + rand() * 0.84;
    // Keep background sensors clear of the named operator nodes.
    const tooClose = NAMED_NODES.some((n) => {
      const dx = (n.nx - nx) * 900;
      const dy = (n.ny - ny) * 420;
      return Math.hypot(dx, dy) < 70;
    });
    if (tooClose) continue;
    nodes.push({
      nx,
      ny,
      radius: 1.6 + rand() * 2,
      tier: rand() > 0.72 ? 'data' : 'edge',
      phase: rand() * Math.PI * 2,
      lean: { x: 0, y: 0 },
    });
  }
  return nodes;
}

function buildBackgroundLinks(nodes: Node2D[]): Link2D[] {
  const links: Link2D[] = [];
  const total = NAMED_NODES.length + nodes.length;
  const nodeAt = (index: number): Node2D | undefined =>
    index < NAMED_NODES.length ? NAMED_NODES[index] : nodes[index - NAMED_NODES.length];
  for (let i = NAMED_NODES.length; i < total; i += 1) {
    // Each background sensor links to its nearest background neighbour.
    let best = -1;
    let bestDist = Infinity;
    for (let j = NAMED_NODES.length; j < total; j += 1) {
      if (i === j) continue;
      const a = nodeAt(i);
      const b = nodeAt(j);
      if (a === undefined || b === undefined) continue;
      const d = Math.hypot((a.nx - b.nx) * 900, (a.ny - b.ny) * 420);
      if (d < bestDist) {
        bestDist = d;
        best = j;
      }
    }
    if (best >= 0 && bestDist < 180) links.push({ a: i, b: best, dashed: false });
  }
  return links;
}

export function HeroCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;

    const rand = mulberry32(0x56414e);
    const backgroundNodes = buildBackgroundNodes(18, rand);
    const nodes = [...NAMED_NODES, ...backgroundNodes];
    const links = [...NAMED_LINKS, ...buildBackgroundLinks(backgroundNodes)];
    const pulses: Pulse[] = [];

    const pointer = { x: -1e4, y: -1e4 };
    let raf = 0;
    let running = false;
    let visible = true;
    let lastSpawn = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onPointerLeave = () => {
      pointer.x = -1e4;
      pointer.y = -1e4;
    };

    const nodePos = (node: Node2D) => {
      const rect = canvas.getBoundingClientRect();
      const baseX = node.nx * rect.width;
      const baseY = node.ny * rect.height;
      return { x: baseX + node.lean.x, y: baseY + node.lean.y };
    };

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Links: brighter when they pass near the pointer.
      for (let li = 0; li < links.length; li += 1) {
        const link = links[li];
        if (link === undefined) continue;
        const a = nodes[link.a];
        const b = nodes[link.b];
        if (a === undefined || b === undefined) continue;
        const posA = nodePos(a);
        const posB = nodePos(b);
        const mx = (posA.x + posB.x) / 2;
        const my = (posA.y + posB.y) / 2;
        const near = Math.hypot(pointer.x - mx, pointer.y - my);
        const proximity = Math.max(0, 1 - near / 160);
        ctx.beginPath();
        ctx.moveTo(posA.x, posA.y);
        ctx.lineTo(posB.x, posB.y);
        if (link.dashed) ctx.setLineDash([5, 6]);
        else ctx.setLineDash([]);
        const base = li < NAMED_LINKS.length ? 0.32 : 0.1;
        ctx.strokeStyle = li < NAMED_LINKS.length ? PALETTE.linkB : PALETTE.linkA;
        ctx.globalAlpha = base + proximity * 0.55;
        ctx.lineWidth = li < NAMED_LINKS.length ? 1.5 : 1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Signal pulses: spawn on named links only, at a gentle cadence.
      if (now - lastSpawn > 650 && pulses.length < 6) {
        lastSpawn = now;
        pulses.push({
          link: Math.floor(rand() * NAMED_LINKS.length),
          t: 0,
          speed: 0.0016 + rand() * 0.0012,
        });
      }
      for (let pi = pulses.length - 1; pi >= 0; pi -= 1) {
        const pulse = pulses[pi];
        if (pulse === undefined) {
          pulses.splice(pi, 1);
          continue;
        }
        pulse.t += pulse.speed * 16.6;
        if (pulse.t >= 1) {
          pulses.splice(pi, 1);
          continue;
        }
        const link = links[pulse.link];
        if (link === undefined) {
          pulses.splice(pi, 1);
          continue;
        }
        const nodeA = nodes[link.a];
        const nodeB = nodes[link.b];
        if (nodeA === undefined || nodeB === undefined) {
          pulses.splice(pi, 1);
          continue;
        }
        const a = nodePos(nodeA);
        const b = nodePos(nodeB);
        const x = a.x + (b.x - a.x) * pulse.t;
        const y = a.y + (b.y - a.y) * pulse.t;
        const fade = Math.sin(pulse.t * Math.PI);
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.pulse;
        ctx.globalAlpha = 0.9 * fade;
        ctx.fill();
        // short trail
        ctx.beginPath();
        ctx.arc(x - (b.x - a.x) * 0.02, y - (b.y - a.y) * 0.02, 1.2, 0, Math.PI * 2);
        ctx.globalAlpha = 0.4 * fade;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Nodes: halo breathing + pointer lean + brightness.
      for (const node of nodes) {
        const pos = nodePos(node);
        const named = node.label !== undefined;
        const dist = Math.hypot(pointer.x - pos.x, pointer.y - pos.y);
        const proximity = Math.max(0, 1 - dist / 130);

        // Ease the lean toward (or back from) the pointer.
        const targetX = proximity * 6 * Math.sign(pointer.x - pos.x || 0);
        const targetY = proximity * 6 * Math.sign(pointer.y - pos.y || 0);
        node.lean.x += (targetX - node.lean.x) * 0.08;
        node.lean.y += (targetY - node.lean.y) * 0.08;

        const breathe = 0.5 + 0.5 * Math.sin(now / 1000 + node.phase);
        const core = node.tier === 'edge' ? PALETTE.edgeCore : PALETTE.dataCore;
        const halo = node.tier === 'edge' ? PALETTE.edgeHalo : PALETTE.dataHalo;

        if (named) {
          const haloR = node.radius * 2.3 + breathe * 3 + proximity * 5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
          ctx.fillStyle = halo;
          ctx.globalAlpha = 0.7 + proximity * 0.3;
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.beginPath();
          ctx.arc(pos.x, pos.y, node.radius, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, node.radius);
          grad.addColorStop(0, core);
          grad.addColorStop(1, node.tier === 'edge' ? PALETTE.edgeDeep : core);
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = PALETTE.label;
          ctx.globalAlpha = 0.85 + proximity * 0.15;
          if (node.label !== undefined) ctx.fillText(node.label, pos.x, pos.y - node.radius - 10);
          ctx.globalAlpha = 1;
        } else {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, node.radius, 0, Math.PI * 2);
          ctx.fillStyle = core;
          ctx.globalAlpha = 0.25 + breathe * 0.3 + proximity * 0.45;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Pointer sensor ring: one quiet ring around the nearest node.
        if (proximity > 0.55 && named) {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, node.radius + 8, 0, Math.PI * 2);
          ctx.strokeStyle = PALETTE.pointerGlow;
          ctx.lineWidth = 1;
          ctx.globalAlpha = (proximity - 0.55) / 0.45;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    };

    const loop = (now: number) => {
      if (running) draw(now);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running || !visible) return;
      running = true;
    };
    const stop = () => {
      running = false;
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const ro = new ResizeObserver(() => resize());
    if (wrapperRef.current !== null) ro.observe(wrapperRef.current);

    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerleave', onPointerLeave);

    start();
    raf = requestAnimationFrame(loop);
    // Paint one frame immediately so the upgrade never shows an empty stage.
    draw(performance.now());
    setLive(true);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="hero-canvas-wrap">
      {/* The original illustration: server-rendered, and the permanent
          fallback for reduced-motion, jsdom and canvas-less browsers.
          Hidden from the layout tree only while the live canvas runs. */}
      {!live && (
        <svg
          aria-label="Live map of protected network nodes"
          className="hero-network"
          role="img"
          viewBox="0 0 900 420"
          xmlns="http://www.w3.org/2000"
        >
          <defs>
            <linearGradient id="vv-link" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#22d3ee" stopOpacity="0.15" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0.75" />
            </linearGradient>
            <radialGradient cx="50%" cy="50%" id="vv-node" r="50%">
              <stop offset="0" stopColor="#67e8f9" />
              <stop offset="1" stopColor="#0891b2" />
            </radialGradient>
          </defs>
          <g className="hero-network-links" fill="none" stroke="url(#vv-link)" strokeWidth="1.6">
            <path d="M150 90 L330 150" />
            <path d="M330 150 L520 80" />
            <path d="M520 80 L740 140" />
            <path d="M150 90 L300 300" />
            <path d="M330 150 L300 300" />
            <path d="M520 80 L620 320" />
            <path d="M300 300 L620 320" />
            <path d="M740 140 L620 320" />
            <path d="M740 140 L520 80" strokeDasharray="5 6" />
            <path d="M150 90 L520 80" strokeDasharray="5 6" />
          </g>
          <g className="hero-network-nodes">
            <g className="hero-node">
              <circle cx="150" cy="90" fill="rgba(34,211,238,0.10)" r="26" />
              <circle cx="150" cy="90" fill="url(#vv-node)" r="11" />
              <text textAnchor="middle" x="150" y="52">
                API Gateway
              </text>
            </g>
            <g className="hero-node">
              <circle cx="330" cy="150" fill="rgba(34,211,238,0.10)" r="24" />
              <circle cx="330" cy="150" fill="url(#vv-node)" r="10" />
              <text textAnchor="middle" x="330" y="118">
                Core K8s
              </text>
            </g>
            <g className="hero-node">
              <circle cx="520" cy="80" fill="rgba(34,211,238,0.10)" r="24" />
              <circle cx="520" cy="80" fill="url(#vv-node)" r="10" />
              <text textAnchor="middle" x="520" y="46">
                Identity
              </text>
            </g>
            <g className="hero-node">
              <circle cx="740" cy="140" fill="rgba(34,211,238,0.10)" r="22" />
              <circle cx="740" cy="140" fill="url(#vv-node)" r="9" />
              <text textAnchor="middle" x="740" y="108">
                Edge CDN
              </text>
            </g>
            <g className="hero-node">
              <circle cx="300" cy="300" fill="rgba(52,211,153,0.10)" r="22" />
              <circle cx="300" cy="300" fill="#34d399" r="9" />
              <text textAnchor="middle" x="300" y="336">
                DB Replica
              </text>
            </g>
            <g className="hero-node">
              <circle cx="620" cy="320" fill="rgba(52,211,153,0.10)" r="22" />
              <circle cx="620" cy="320" fill="#34d399" r="9" />
              <text textAnchor="middle" x="620" y="356">
                Backup Vault
              </text>
            </g>
          </g>
        </svg>
      )}
      <canvas
        ref={canvasRef}
        className="hero-canvas"
        role="img"
        aria-label="Live map of protected network nodes"
        aria-hidden={!live}
      />
    </div>
  );
}
