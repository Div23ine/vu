'use client';

import { useEffect, useRef } from 'react';

type Point = { x: number; y: number; z: number; size: number; hue: number; phase: number };

function makePoints(count: number): Point[] {
  const points: Point[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const cleft = Math.exp(-Math.pow(x * 5.2, 2)) * 0.2;
    const folds = 1 + 0.075 * Math.sin(theta * 5 + y * 11) + 0.045 * Math.cos(theta * 9 - y * 7);
    points.push({
      x: x * (1 - cleft) * folds * (1 + 0.12 * Math.sin(y * 5)),
      y: y * folds,
      z: z * folds,
      size: 0.55 + Math.random() * 1.35,
      hue: 112 + Math.random() * 38,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return points;
}

export function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const points = makePoints(1700);
    const nodes = points.slice(0, 330);
    let width = 0;
    let height = 0;
    let frame = 0;
    let animation = 0;
    let pointerX = 0;
    let pointerY = 0;
    let scrollProgress = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointer = (event: PointerEvent) => {
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.22;
      pointerY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 0.18;
    };
    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      scrollProgress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height, 1)));
    };

    const draw = () => {
      frame += 1;
      context.clearRect(0, 0, width, height);
      const time = reducedMotion ? 0 : frame * 0.003;
      const scale = Math.min(width * 0.34, height * 0.48);
      const centerX = width * 0.66;
      const centerY = height * 0.49;
      const rotation = time * 0.23 + scrollProgress * 0.65;
      const tilt = -0.12 + pointerY + scrollProgress * 0.16;
      const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
      const columnPhase = smooth(scrollProgress / 0.58);
      const breakPhase = smooth((scrollProgress - 0.48) / 0.52);
      const morph = columnPhase;
      const projected: Array<{ x: number; y: number; z: number; size: number; hue: number; alpha: number; phase: number }> = [];

      for (const point of points) {
        const drift = reducedMotion ? 0 : Math.sin(time * 1.7 + point.phase) * 0.018;
        const ripple = reducedMotion ? 0 : Math.sin(time * 1.25 + point.phase * 2.4) * 0.012;
        const orbitBend = reducedMotion ? 0 : Math.cos(time * 0.72 + point.phase) * 0.018;
        // The sphere twists into a vertical neural column, then breaks into outward streams.
        const angle = Math.atan2(point.z, point.x) + point.y * 2.7 + time * 0.12;
        const radial = 0.16 + Math.sqrt(point.x * point.x + point.z * point.z) * 0.34;
        const columnX = Math.cos(angle) * radial + point.x * 0.08;
        const columnY = point.y * 1.72;
        const columnZ = Math.sin(angle) * radial;
        const streamAngle = point.phase + point.y * 1.9;
        const streamRadius = 0.18 + Math.abs(point.y) * 0.58 + (point.size / 2) * 0.18;
        const streamX = Math.cos(streamAngle) * streamRadius + point.x * 0.34;
        const streamY = point.y * 1.92 + Math.sin(point.phase * 2) * 0.12;
        const streamZ = Math.sin(streamAngle) * streamRadius + point.z * 0.34;
        const formedX = point.x + (columnX - point.x) * columnPhase;
        const formedY = point.y + (columnY - point.y) * columnPhase;
        const formedZ = point.z + (columnZ - point.z) * columnPhase;
        const px = (formedX + (streamX - formedX) * breakPhase) * (1 + drift + ripple) + Math.cos(point.phase * 1.7) * breakPhase * 0.08;
        const py = (formedY + (streamY - formedY) * breakPhase) * (1 + drift) + Math.sin(point.phase * 1.3) * breakPhase * 0.07;
        const pz = (formedZ + (streamZ - formedZ) * breakPhase) * (1 + drift + orbitBend);
        const rx = px * Math.cos(rotation) - pz * Math.sin(rotation);
        const rz = px * Math.sin(rotation) + pz * Math.cos(rotation);
        const ry = py * Math.cos(tilt) - rz * Math.sin(tilt);
        const depth = py * Math.sin(tilt) + rz * Math.cos(tilt);
        const perspective = 2.65 / (2.65 - depth * 0.55);
        projected.push({
          x: centerX + (rx + pointerX) * scale * perspective,
          y: centerY + (ry + pointerY) * scale * perspective,
          z: depth,
          size: point.size * perspective,
          hue: point.hue,
          phase: point.phase,
          alpha: Math.max(0.012, Math.min(0.96, (0.38 + (depth + 1) * 0.28) * (1 - breakPhase * (0.2 + Math.abs(Math.sin(point.phase * 1.9)) * 0.42)))),
        });
      }

      // Draw far particles first so near particles naturally sit above them.
      projected.sort((a, b) => a.z - b.z);

      const visibleNodes = projected.slice(0, nodes.length);
      for (let i = 0; i < visibleNodes.length; i += 1) {
        const a = visibleNodes[i];
        for (let j = i + 1; j < Math.min(i + 15, visibleNodes.length); j += 1) {
          const b = visibleNodes[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < scale * 0.12) {
            context.strokeStyle = `rgba(105, 255, 126, ${(1 - distance / (scale * 0.12)) * 0.105 * a.alpha})`;
            context.lineWidth = 0.55;
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.stroke();
          }
        }
      }

      // Fine streaks trail the particles as the vertical form fractures into streams.
      if (breakPhase > 0.015) {
        const trailStrength = Math.min(1, breakPhase * 1.8);
        for (let i = 0; i < projected.length; i += 7) {
          const p = projected[i];
          const length = 5 + trailStrength * (12 + (i % 5) * 4);
          context.strokeStyle = `rgba(104,255,139,${trailStrength * p.alpha * 0.24})`;
          context.lineWidth = 0.55 + trailStrength * 0.45;
          context.beginPath();
          context.moveTo(p.x, p.y);
          context.lineTo(p.x - Math.cos(p.phase + time) * length, p.y - Math.sin(p.phase + time) * length);
          context.stroke();
        }
      }

      for (const point of projected) {
        context.beginPath();
        context.fillStyle = `hsla(${point.hue}, 94%, ${58 + point.alpha * 15}%, ${point.alpha})`;
        context.shadowColor = `hsla(${point.hue}, 100%, 62%, 0.56)`;
        context.shadowBlur = point.size * 3.8;
        context.arc(point.x, point.y, point.size, 0, Math.PI * 2);
        context.fill();
      }
      context.shadowBlur = 0;

      // Thin orbital traces emerge from the sculpture as it becomes a scan scene.
      if (morph > 0.12) {
        const orbitAlpha = Math.min(0.24, (morph - 0.12) * 0.34);
        context.save();
        context.translate(centerX, centerY);
        context.rotate(-0.24 + time * 0.08);
        context.strokeStyle = `rgba(115,255,145,${orbitAlpha})`;
        context.lineWidth = 0.75;
        context.setLineDash([3, 9]);
        context.beginPath();
        context.ellipse(0, 0, scale * 0.54, scale * 0.2, 0, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
        const pulseAngle = time * 0.7 + morph * 2.2;
        context.fillStyle = `rgba(170,255,185,${Math.min(0.9, orbitAlpha * 3.2)})`;
        context.shadowColor = 'rgba(100,255,140,.9)';
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(Math.cos(pulseAngle) * scale * 0.54, Math.sin(pulseAngle) * scale * 0.2, 2.2, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      // The scan beam travels through the particle sculpture as the next scene approaches.
      if (scrollProgress > 0.015) {
        const scanY = height * (0.18 + morph * 0.64);
        const scanAlpha = Math.sin(Math.PI * Math.min(1, scrollProgress)) * 0.5;
        const beam = context.createLinearGradient(width * 0.18, scanY, width * 0.98, scanY);
        beam.addColorStop(0, 'rgba(91,255,127,0)');
        beam.addColorStop(0.48, `rgba(91,255,127,${scanAlpha})`);
        beam.addColorStop(1, 'rgba(91,255,127,0)');
        context.strokeStyle = beam;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(width * 0.18, scanY);
        context.lineTo(width * 0.98, scanY);
        context.stroke();
        context.fillStyle = `rgba(130,255,157,${scanAlpha * 0.12})`;
        context.fillRect(width * 0.18, scanY - 13, width * 0.8, 26);
      }

      if (!reducedMotion) {
        for (let i = 0; i < 22; i += 1) {
          const x = ((i * 137.5 + frame * (i % 2 ? 0.08 : -0.045)) % (width + 80)) - 40;
          const y = (i * 83.7 + Math.sin(time + i) * 18) % height;
          const s = 2 + (i % 3) * 1.3;
          context.strokeStyle = `rgba(115, 255, 139, ${0.16 + (i % 4) * 0.055})`;
          context.lineWidth = 0.8;
          context.beginPath();
          context.moveTo(x, y - s);
          context.lineTo(x + s, y + s);
          context.lineTo(x - s, y + s);
          context.closePath();
          context.stroke();
        }
      }
      if (!reducedMotion) animation = window.requestAnimationFrame(draw);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    resize();
    onScroll();
    draw();

    return () => {
      window.cancelAnimationFrame(animation);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return <canvas ref={canvasRef} className="vv-particle-canvas" aria-hidden="true" />;
}
