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
      const morph = scrollProgress * scrollProgress * (3 - 2 * scrollProgress);
      const dispersion = 1 + Math.pow(scrollProgress, 1.35) * 0.9;
      const projected: Array<{ x: number; y: number; z: number; size: number; hue: number; alpha: number }> = [];

      for (const point of points) {
        const drift = reducedMotion ? 0 : Math.sin(time * 1.7 + point.phase) * 0.018;
        const ripple = reducedMotion ? 0 : Math.sin(time * 1.25 + point.phase * 2.4) * 0.012;
        const orbitBend = reducedMotion ? 0 : Math.cos(time * 0.72 + point.phase) * 0.018;
        // Stretch the particle mass into a vertical scan-form as the visitor scrolls.
        const tallX = point.x * (0.48 + Math.abs(point.y) * 0.22);
        const tallY = point.y * 1.42;
        const tallZ = point.z * 0.72;
        const peel = morph * morph * 0.62;
        const px = (point.x + (tallX - point.x) * morph + Math.cos(point.phase * 1.7) * peel) * (1 + drift) * dispersion;
        const py = (point.y + (tallY - point.y) * morph + Math.sin(point.phase * 1.3) * peel) * (1 + drift) * dispersion;
        const pz = (point.z + (tallZ - point.z) * morph + Math.sin(point.phase * 2.1) * peel) * (1 + drift) * dispersion;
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
          alpha: Math.max(0.035, Math.min(0.96, (0.38 + (depth + 1) * 0.28) * (1 - morph * 0.2) * (1 - Math.max(0, morph - 0.38) * (0.24 + Math.abs(Math.sin(point.phase * 1.9)) * 0.52)))),
        });
      }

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
