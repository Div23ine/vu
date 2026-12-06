'use client';

import type { PointerEvent } from 'react';

/**
 * Lightweight CSS 3D artwork for the public-site hero.
 *
 * The scene uses CSS perspective and layered transforms rather than WebGL:
 * it remains crisp on low-powered devices, has no model downloads, and
 * degrades to a static composition when motion is reduced.
 */
export function HeroDepth() {
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    event.currentTarget.style.setProperty('--tilt-x', `${(0.5 - y) * 8}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${(x - 0.5) * 12}deg`);
  };

  const resetPointer = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <div
      className="hero-depth"
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <div className="hero-depth__atmosphere" />
      <div className="hero-depth__scene">
        <div className="hero-depth__orbit hero-depth__orbit--one">
          <span className="hero-depth__satellite hero-depth__satellite--one" />
          <span className="hero-depth__satellite hero-depth__satellite--two" />
        </div>
        <div className="hero-depth__orbit hero-depth__orbit--two">
          <span className="hero-depth__satellite hero-depth__satellite--three" />
        </div>
        <div className="hero-depth__orbit hero-depth__orbit--three" />
        <div className="hero-depth__core">
          <span className="hero-depth__core-inner" />
          <span className="hero-depth__core-glint" />
        </div>
        <span className="hero-depth__node hero-depth__node--north" />
        <span className="hero-depth__node hero-depth__node--east" />
        <span className="hero-depth__node hero-depth__node--south" />
        <span className="hero-depth__node hero-depth__node--west" />
      </div>
      <div className="hero-depth__readout hero-depth__readout--top">
        <span className="hero-depth__readout-dot" />
        SURFACE / 3D TOPOLOGY
      </div>
      <div className="hero-depth__readout hero-depth__readout--bottom">
        <span>VUNVAULT</span>
        <span className="hero-depth__readout-line" />
        <span>DEFENSE IN DEPTH</span>
      </div>
    </div>
  );
}
