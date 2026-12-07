'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

const vertexShader = `
  attribute float aPhase;
  attribute float aSize;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uTime;
  uniform float uMorph;

  void main() {
    vec3 p = position;
    float angle = atan(p.z, p.x) + p.y * 2.35 + uTime * 0.075;
    float radial = 0.18 + length(p.xz) * 0.52;
    vec3 column = vec3(cos(angle) * radial, p.y * 1.72, sin(angle) * radial);
    vec3 stream = vec3(
      cos(aPhase + p.y * 1.7) * (0.28 + abs(p.y) * 0.72),
      p.y * 1.94 + sin(aPhase * 2.0) * 0.11,
      sin(aPhase + p.y * 1.7) * (0.28 + abs(p.y) * 0.72)
    );

    float columnMix = smoothstep(0.0, 0.62, uMorph) * 0.78;
    float streamMix = smoothstep(0.48, 1.0, uMorph);
    p = mix(p, column, columnMix);
    p = mix(p, stream, streamMix);
    p += normalize(p + vec3(0.001)) * sin(uTime * 1.35 + aPhase) * 0.012;

    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize * (19.0 / max(1.0, -viewPosition.z));
    vColor = color;
    vAlpha = 0.94 - streamMix * 0.28;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float distanceToCenter = length(gl_PointCoord - vec2(0.5));
    float core = 1.0 - smoothstep(0.06, 0.34, distanceToCenter);
    float halo = 1.0 - smoothstep(0.12, 0.5, distanceToCenter);
    float alpha = (core * 0.88 + halo * 0.22) * vAlpha;
    if (alpha < 0.012) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createParticleGeometry() {
  const count = 1580;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  const blue = new THREE.Color('#44a6fa');
  const ice = new THREE.Color('#b9e1ff');
  const champagne = new THREE.Color('#d6b77a');
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const random = (value: number) => {
    const n = Math.sin(value * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const cleft = 1 - 0.2 * Math.exp(-Math.pow(x * 4.8, 2));
    const folds = 1 + 0.085 * Math.sin(theta * 5 + y * 11) + 0.045 * Math.cos(theta * 9 - y * 7);
    const index = i * 3;

    positions[index] = x * 1.48 * cleft * folds * (1 + 0.08 * Math.sin(y * 5));
    positions[index + 1] = y * 1.86 * folds;
    positions[index + 2] = z * 1.18 * folds;

    const accent = i % 13 === 0 ? 0.76 : i % 5 === 0 ? 0.2 : random(i) * 0.1;
    const color = blue.clone().lerp(i % 13 === 0 ? champagne : ice, accent);
    colors[index] = color.r;
    colors[index + 1] = color.g;
    colors[index + 2] = color.b;
    phases[i] = random(i + 19) * Math.PI * 2;
    sizes[i] = 1.1 + random(i + 83) * 2.2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

function ParticleSculpture({ reducedMotion }: { reducedMotion: boolean }) {
  const geometry = useMemo(createParticleGeometry, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uMorph: { value: 0 },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!reducedMotion) {
      material.uniforms.uTime.value = state.clock.elapsedTime;
      if (spin.current) {
        spin.current.rotation.y += Math.min(delta, 0.04) * 0.055;
        spin.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.16) * 0.055;
      }
    }
  });

  useGSAP(() => {
    const particleGroup = group.current;
    if (reducedMotion || !particleGroup || !material.uniforms.uMorph) return;
    gsap.registerPlugin(ScrollTrigger);
    const hero = document.querySelector('.vv-cinematic-hero');
    if (!hero) return;

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 1.15,
        invalidateOnRefresh: true,
      },
    });

    timeline
      .to(material.uniforms.uMorph, { value: 1, ease: 'none' }, 0)
      .to(particleGroup.position, { x: 1.22, y: 0.24, z: -0.45, ease: 'none' }, 0)
      .to(particleGroup.scale, { x: 0.76, y: 0.76, z: 0.76, ease: 'none' }, 0)
      .to(particleGroup.rotation, { y: 0.85, x: 0.24, ease: 'none' }, 0);
  }, { dependencies: [reducedMotion], revertOnUpdate: true });

  return (
    <group ref={group}>
      <group ref={spin}>
        <points geometry={geometry} frustumCulled={false} material={material} />
        <mesh rotation={[0.72, 0.12, -0.3]}>
          <torusGeometry args={[2.16, 0.0035, 5, 180]} />
          <meshBasicMaterial color="#44a6fa" transparent opacity={0.3} />
        </mesh>
        <mesh rotation={[1.1, -0.34, 0.18]}>
          <torusGeometry args={[2.36, 0.0022, 4, 180]} />
          <meshBasicMaterial color="#d6b77a" transparent opacity={0.2} />
        </mesh>
        <mesh rotation={[0.18, 0.62, 0.7]}>
          <torusGeometry args={[1.92, 0.002, 4, 160]} />
          <meshBasicMaterial color="#a9d9ff" transparent opacity={0.16} />
        </mesh>
      </group>
    </group>
  );
}

export function ParticleField() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    const updateMotion = () => setReducedMotion(media?.matches ?? false);
    updateMotion();
    media?.addEventListener('change', updateMotion);

    const hero = document.querySelector('.vv-cinematic-hero');
    const observer = hero && 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          const entry = entries[0];
          if (entry) setActive(entry.isIntersecting);
        }, { threshold: 0.01 })
      : null;
    if (hero && observer) observer.observe(hero);

    return () => {
      media?.removeEventListener('change', updateMotion);
      observer?.disconnect();
    };
  }, []);

  return (
    <Canvas
      dpr={[1, 1.45]}
      frameloop={reducedMotion || !active ? 'demand' : 'always'}
      camera={{ position: [0, 0, 6.4], fov: 42 }}
      fallback={<div className="vv-particle-fallback" aria-hidden="true" />}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#06101d', 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <ParticleSculpture reducedMotion={reducedMotion} />
    </Canvas>
  );
}
