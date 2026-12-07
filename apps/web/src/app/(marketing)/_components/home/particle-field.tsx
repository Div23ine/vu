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
    // A split, folded silhouette suggests a neural structure rather than a generic sphere.
    const cleft = Math.exp(-Math.pow(x * 5.2, 2)) * 0.16;
    const fold = 1 + 0.055 * Math.sin(theta * 5 + y * 11) + 0.035 * Math.cos(theta * 9 - y * 7);
    points.push({
      x: x * (1 - cleft) * fold * (1 + 0.10 * Math.sin(y * 5)),
      y: y * fold,
      z: z * fold,
      size: 0.55 + Math.random() * 1.25,
      hue: 184 + Math.random() * 112,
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
    const points = makePoints(1450);
    const nodes = points.slice(0, 310);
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
      const projected: Array<{ x: number; y: number; z: number; size: number; hue: number; alpha: number }> = [];

      for (const point of points) {
        const drift = reducedMotion ? 0 : Math.sin(time * 1.7 + point.phase) * 0.012;
        const px = point.x * (1 + drift);
        const py = point.y * (1 + drift);
        const pz = point.z * (1 + drift);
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
          alpha: Math.max(0.14, Math.min(0.92, 0.42 + (depth + 1) * 0.25)),
        });
      }

      // Fine links form a living network at the front of the particle structure.
      const visibleNodes = projected.slice(0, nodes.length);
      for (let i = 0; i < visibleNodes.length; i += 1) {
        const a = visibleNodes[i];
        for (let j = i + 1; j < Math.min(i + 15, visibleNodes.length); j += 1) {
          const b = visibleNodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distance = Math.hypot(dx, dy);
          if (distance < scale * 0.115) {
            context.strokeStyle = `rgba(92, 177, 220, ${(1 - distance / (scale * 0.115)) * 0.12 * a.alpha})`;
            context.lineWidth = 0.55;
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.stroke();
          }
        }
      }

      for (const point of projected) {
        context.beginPath();
        context.fillStyle = `hsla(${point.hue}, 92%, ${point.hue > 250 ? 72 : 66}%, ${point.alpha})`;
        context.shadowColor = `hsla(${point.hue}, 95%, 66%, 0.5)`;
        context.shadowBlur = point.size * 3.2;
        context.arc(point.x, point.y, point.size, 0, Math.PI * 2);
        context.fill();
      }
      context.shadowBlur = 0;

      // A few drifting fragments give the scene depth without competing with the copy.
      if (!reducedMotion) {
        for (let i = 0; i < 18; i += 1) {
          const x = ((i * 137.5 + frame * (i % 2 ? 0.08 : -0.045)) % (width + 80)) - 40;
          const y = (i * 83.7 + Math.sin(time + i) * 18) % height;
          const s = 2 + (i % 3) * 1.3;
          context.strokeStyle = `rgba(125, 170, 232, ${0.18 + (i % 4) * 0.055})`;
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
