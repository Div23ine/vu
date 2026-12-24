'use client';

/* R3F maps JSX props directly onto three.js objects (`position`, `geometry`,
 * `material`, `args`, `attach`, …) — legitimate here, unknown to the React
 * linter. Same escape hatch as site-header.tsx's `no-img-element` block. */
/* eslint-disable react/no-unknown-property */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * VUNVAULT signature hero scene — a particle "security architecture" that
 * morphs between three recognisable forms (docs/frontend-redesign/):
 *
 *   shield   — protection      (solid core, rim-emphasised silhouette)
 *   network  — discovery        (six monitored clusters + link dust, the same
 *                                nodes the SVG fallback map labels)
 *   topology — infrastructure   (globe of meridian/latitude rings, shell dust
 *                                and three tilted orbital perimeter rings)
 *
 * Every point eases to the next form with its own delay, so each morph reads
 * as formation/dissolution rather than a hard swap. A thin scan ring sweeps
 * periodically (the 3D echo of the panel's CSS scanline), ambient glow
 * sprites give volumetric light, and the whole group answers the pointer with
 * a gentle parallax tilt.
 *
 * This file is loaded ONLY through `next/dynamic` from `scene-frame.tsx`
 * (which gates on reduced motion, small viewports, WebGL availability and
 * idle time), so three.js stays in a lazy static chunk and the OpenNext
 * Worker never sees it. It is artwork, not UI chrome: the literal colours
 * mirror `network-map.tsx`'s artwork palette (cyan edge tier, azure brand,
 * emerald data tier) under the repo's artwork exception.
 *
 * Performance: ~3000 additive points, one draw call for points + one for the
 * link lines + one ring + 3 sprites, antialias off, dpr capped at 1.75, no
 * lights (shader/flat materials only), render loop paused off-screen.
 */

export interface SecuritySceneProps {
  /** false pauses the render loop (frame off-screen). */
  active: boolean;
}

// ————————————————————————————————————————————————————————————————
// Constants
// ————————————————————————————————————————————————————————————————

const COUNT = 3000;
const HOLD_SECONDS = 5.2;
const MORPH_SECONDS = 2.4;
const MAX_DELAY = 0.34; // portion of the morph window used for stagger
const RING_PERIOD = 4.6;

// Palette (artwork exception — see file header).
const CYAN = new THREE.Color('#22d3ee');
const AZURE = new THREE.Color('#3b99fc');
const EMERALD = new THREE.Color('#34d399');
const ABYSS = '#05070a';

// The six monitored nodes, mapped from the SVG map's 900×420 viewBox
// (x-450)/450·5 , -(y-210)/210·2.3 — order matches network-map.tsx.
const NODES: ReadonlyArray<readonly [number, number]> = [
  [-3.33, 1.31], // API Gateway  (150, 90)
  [-1.33, 0.66], // Core K8s     (330, 150)
  [0.78, 1.42], // Identity     (520, 80)
  [3.22, 0.77], // Edge CDN     (740, 140)
  [-1.67, -0.99], // DB Replica  (300, 300)
  [1.89, -1.2], // Backup Vault (620, 320)
];

// Same patrol links the SVG fallback draws.
const EDGES: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 4],
  [1, 4],
  [2, 5],
  [4, 5],
  [3, 5],
  [3, 2],
  [0, 2],
];

// ————————————————————————————————————————————————————————————————
// Deterministic sampling helpers
// ————————————————————————————————————————————————————————————————

/** mulberry32 — deterministic PRNG so the artwork is stable across renders. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shield half-width. t∈[0,1]: 0 = bottom tip, 1 = top. */
function shieldHalfWidth(t: number): number {
  if (t <= 0.65) return 0.98 * Math.pow(Math.sin((Math.PI / 2) * (t / 0.65)), 0.85);
  const u = (t - 0.65) / 0.35;
  return 0.98 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 0.55, 2)));
}

function buildShield(rand: () => number): Float32Array {
  const arr = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i += 1) {
    const t = rand();
    const w = shieldHalfWidth(t);
    const onRim = rand() < 0.34;
    const x = (onRim ? (rand() < 0.5 ? -w : w) : (rand() * 2 - 1) * w) * 1.15;
    const y = (-1.25 + t * 2.35) * 0.92;
    const z = (rand() - 0.5) * 0.1 - Math.pow(Math.abs(x) / 1.13, 2) * 0.14;
    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }
  return arr;
}

function buildNetwork(rand: () => number): Float32Array {
  const arr = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i += 1) {
    const roll = rand();
    if (roll < 0.62) {
      // Cluster dust around a node.
      const node = NODES[(rand() * NODES.length) | 0] ?? [0, 0];
      const angle = rand() * Math.PI * 2;
      const radius = Math.pow(rand(), 1.6) * 0.42;
      arr[i * 3] = node[0] + Math.cos(angle) * radius;
      arr[i * 3 + 1] = node[1] + Math.sin(angle) * radius * 0.85;
      arr[i * 3 + 2] = (rand() - 0.5) * 0.22;
    } else if (roll < 0.86) {
      // Link dust between two clusters (the patrol lines, in points).
      const edge = EDGES[(rand() * EDGES.length) | 0] ?? [0, 1];
      const a = NODES[edge[0]] ?? [0, 0];
      const b = NODES[edge[1]] ?? [0, 0];
      const s = rand();
      arr[i * 3] = a[0] + (b[0] - a[0]) * s + (rand() - 0.5) * 0.08;
      arr[i * 3 + 1] = a[1] + (b[1] - a[1]) * s + (rand() - 0.5) * 0.08;
      arr[i * 3 + 2] = (rand() - 0.5) * 0.12;
    } else {
      // Sparse ambient field.
      arr[i * 3] = (rand() * 2 - 1) * 4.6;
      arr[i * 3 + 1] = (rand() * 2 - 1) * 2.2;
      arr[i * 3 + 2] = (rand() * 2 - 1) * 0.9 - 0.5;
    }
  }
  return arr;
}

function buildTopology(rand: () => number): Float32Array {
  const arr = new Float32Array(COUNT * 3);
  const DEG = Math.PI / 180;
  const LATITUDES = [-60, -30, 0, 30, 60];
  const ORBIT_TILTS = [0.45, -0.3, 1.25];
  for (let i = 0; i < COUNT; i += 1) {
    const roll = rand();
    let x: number;
    let y: number;
    let z: number;
    if (roll < 0.55) {
      // Meridian and latitude rings — the globe's wireframe.
      const radius = 1.52 + (rand() - 0.5) * 0.04;
      const angle = rand() * Math.PI * 2;
      if (rand() < 0.45) {
        const lat = (LATITUDES[(rand() * LATITUDES.length) | 0] ?? 0) * DEG;
        const ringRadius = radius * Math.cos(lat);
        x = Math.cos(angle) * ringRadius;
        y = radius * Math.sin(lat) + (rand() - 0.5) * 0.04;
        z = Math.sin(angle) * ringRadius;
      } else {
        const lon = ((rand() * 12) | 0) * 15 * DEG;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        x = Math.cos(lon) * px;
        y = py;
        z = Math.sin(lon) * px;
      }
    } else if (roll < 0.8) {
      // Shell dust over the sphere's surface.
      const u = rand() * 2 - 1;
      const angle = rand() * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const radius = 1.5 + (rand() - 0.5) * 0.06;
      x = s * Math.cos(angle) * radius;
      y = u * radius;
      z = s * Math.sin(angle) * radius;
    } else {
      // Three tilted orbital perimeter rings (satellite sweeps).
      const orbit = (rand() * ORBIT_TILTS.length) | 0;
      const tilt = ORBIT_TILTS[orbit] ?? 0.45;
      const angle = rand() * Math.PI * 2;
      const radius = 2.05 + orbit * 0.22 + (rand() - 0.5) * 0.04;
      x = Math.cos(angle) * radius;
      y = Math.sin(angle) * radius * Math.sin(tilt);
      z = Math.sin(angle) * radius * Math.cos(tilt);
    }
    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }
  return arr;
}

// ————————————————————————————————————————————————————————————————
// Shaders
// ————————————————————————————————————————————————————————————————

const VERTEX = /* glsl */ `
  attribute float aSeed;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uDpr;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    // Ambient drift: the architecture breathes without any CPU work.
    vec3 p = position;
    p.x += sin(uTime * 0.55 + aSeed * 6.28318) * 0.022;
    p.y += cos(uTime * 0.48 + aSeed * 4.71239) * 0.022;
    p.z += sin(uTime * 0.40 + aSeed * 9.42478) * 0.02;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uDpr * (44.0 / max(0.001, -mv.z));
    vColor = aColor;
    vTwinkle = 0.6 + 0.4 * sin(uTime * 1.3 + aSeed * 12.56637);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.08, d) * vTwinkle * 1.15;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

/** White radial-gradient canvas texture, tinted per sprite via material color. */
function makeGlowTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.32)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

// ————————————————————————————————————————————————————————————————
// Scene
// ————————————————————————————————————————————————————————————————

function Architecture() {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const morph = useRef({
    mode: 0,
    next: 1,
    phase: 'hold' as 'hold' | 'morph',
    timer: 2.8,
    t: 0,
    from: null as Float32Array | null,
    to: null as Float32Array | null,
  });

  const assets = useMemo(() => {
    const rand = mulberry32(0x56a7d3);

    const shapes: Float32Array[] = [buildShield(rand), buildNetwork(rand), buildTopology(rand)];

    const positions = new Float32Array(shapes[0] ?? new Float32Array(COUNT * 3));
    const seeds = new Float32Array(COUNT);
    const sizes = new Float32Array(COUNT);
    const colors = new Float32Array(COUNT * 3);
    const delays = new Float32Array(COUNT);
    const mixed = new THREE.Color();
    for (let i = 0; i < COUNT; i += 1) {
      seeds[i] = rand();
      sizes[i] = 0.7 + Math.pow(rand(), 2.2) * 1.9;
      delays[i] = Math.pow(rand(), 0.75) * MAX_DELAY;
      if (rand() < 0.06) {
        mixed.copy(EMERALD);
      } else {
        mixed.copy(CYAN).lerp(AZURE, rand());
      }
      colors[i * 3] = mixed.r;
      colors[i * 3 + 1] = mixed.g;
      colors[i * 3 + 2] = mixed.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDpr: { value: 1 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Link lines — visible only while the network form is active.
    const linePositions = new Float32Array(EDGES.length * 6);
    EDGES.forEach((edge, index) => {
      const a = NODES[edge[0]] ?? [0, 0];
      const b = NODES[edge[1]] ?? [0, 0];
      linePositions.set([a[0], a[1], 0.02, b[0], b[1], 0.02], index * 6);
    });
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Scan ring — the periodic sweep.
    const ringGeometry = new THREE.RingGeometry(0.985, 1.0, 96);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Ground lattice — the architectural environment.
    const grid = new THREE.GridHelper(11, 26, 0x1e7be0, 0x12283a);
    grid.position.y = -1.62;
    const gridMaterial = grid.material as THREE.LineBasicMaterial;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.14;
    gridMaterial.depthWrite = false;

    return {
      shapes,
      delays,
      geometry,
      material,
      lineGeometry,
      lineMaterial,
      ringGeometry,
      ringMaterial,
      grid,
      glowTexture: makeGlowTexture(),
    };
  }, []);

  // Manual disposal for the imperative assets (JSX-created ones are handled by R3F).
  useEffect(
    () => () => {
      assets.geometry.dispose();
      assets.material.dispose();
      assets.lineGeometry.dispose();
      assets.lineMaterial.dispose();
      assets.ringGeometry.dispose();
      assets.ringMaterial.dispose();
      assets.grid.geometry.dispose();
      (assets.grid.material as THREE.Material).dispose();
      assets.glowTexture.dispose();
    },
    [assets],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    const { uTime, uDpr } = assets.material.uniforms;
    if (uTime !== undefined) uTime.value = time;
    if (uDpr !== undefined) uDpr.value = state.gl.getPixelRatio();

    const m = morph.current;
    const positionAttribute = assets.geometry.getAttribute('position') as THREE.BufferAttribute;
    const out = positionAttribute.array as Float32Array;

    if (m.phase === 'hold') {
      m.timer -= delta;
      if (m.timer <= 0) {
        m.from = new Float32Array(out); // snapshot current assembly
        m.to = assets.shapes[m.next] ?? null;
        if (m.to !== null) {
          m.t = 0;
          m.phase = 'morph';
        } else {
          m.timer = HOLD_SECONDS;
        }
      }
    } else {
      m.t = Math.min(1, m.t + delta / MORPH_SECONDS);
      const from = m.from;
      const to = m.to;
      if (from !== null && to !== null) {
        const span = 1 - MAX_DELAY;
        for (let i = 0; i < COUNT; i += 1) {
          const delay = assets.delays[i] ?? 0;
          const local = Math.max(0, Math.min(1, (m.t - delay) / span));
          const e = local * local * (3 - 2 * local); // smoothstep
          const j = i * 3;
          const fx = from[j] ?? 0;
          const fy = from[j + 1] ?? 0;
          const fz = from[j + 2] ?? 0;
          out[j] = fx + ((to[j] ?? 0) - fx) * e;
          out[j + 1] = fy + ((to[j + 1] ?? 0) - fy) * e;
          out[j + 2] = fz + ((to[j + 2] ?? 0) - fz) * e;
        }
        positionAttribute.needsUpdate = true;
      }
      if (m.t >= 1) {
        m.mode = m.next;
        m.next = (m.next + 1) % assets.shapes.length;
        m.phase = 'hold';
        m.timer = HOLD_SECONDS;
        m.from = null;
        m.to = null;
      }
    }

    // Link lines fade in only while the network form owns the stage.
    const networkLive = m.phase === 'hold' ? m.mode === 1 : m.t > 0.5 ? m.next === 1 : m.mode === 1;
    assets.lineMaterial.opacity +=
      ((networkLive ? 0.55 : 0) - assets.lineMaterial.opacity) * Math.min(1, delta * 3);

    // Scan ring sweep.
    const ringPhase = (time % RING_PERIOD) / RING_PERIOD;
    if (ringRef.current !== null) {
      ringRef.current.scale.setScalar(0.7 + ringPhase * 3.6);
      assets.ringMaterial.opacity = 0.3 * (1 - ringPhase) * (1 - ringPhase);
    }

    // Pointer parallax over a gentle ambient sway.
    const group = groupRef.current;
    if (group !== null) {
      const targetY = Math.sin(time * 0.16) * 0.16 + state.pointer.x * 0.3;
      const targetX = Math.cos(time * 0.11) * 0.06 - state.pointer.y * 0.18;
      group.rotation.y += (targetY - group.rotation.y) * Math.min(1, delta * 2.2);
      group.rotation.x += (targetX - group.rotation.x) * Math.min(1, delta * 2.2);
    }
  });

  return (
    <group ref={groupRef}>
      <points geometry={assets.geometry} material={assets.material} frustumCulled={false} />
      <lineSegments geometry={assets.lineGeometry} material={assets.lineMaterial} />
      <mesh
        ref={ringRef}
        geometry={assets.ringGeometry}
        material={assets.ringMaterial}
        rotation={[0.18, 0, -0.12]}
      />
      <primitive object={assets.grid} />
      {/* Ambient light fields — volumetric-style glow on the cheap. */}
      <sprite scale={[7, 4.6, 1]} position={[0.3, 0.55, -2.6]}>
        <spriteMaterial
          map={assets.glowTexture}
          color="#22d3ee"
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite scale={[5, 3.2, 1]} position={[-2.4, -0.4, -3.1]}>
        <spriteMaterial
          map={assets.glowTexture}
          color="#3b99fc"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite scale={[2.6, 2.6, 1]} position={[2.1, -1.1, -2.2]}>
        <spriteMaterial
          map={assets.glowTexture}
          color="#34d399"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

export function SecurityScene({ active }: SecuritySceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.35, 6.4], fov: 42 }}
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
    >
      <fog attach="fog" args={[ABYSS, 9.5, 15]} />
      <Architecture />
    </Canvas>
  );
}
