---
name: particle-systems
description: Design and implement performant interactive particle systems for cinematic web experiences, including organic forms, morphing, trails, depth, and scroll-linked motion.
---
# Particle Systems for Cinematic Web

## Choose the right renderer
- Use Canvas 2D for modest particle counts and simple 2D effects.
- Use Three.js / React Three Fiber for real depth, GPU buffers, instancing, camera movement, and large particle populations.
- Do not move an existing stable Canvas implementation to WebGL without a clear visual or performance benefit.

## Design requirements
- Build an authored shape or field with a clear silhouette; avoid uniform random-dot backgrounds.
- Use deterministic seeds for repeatable composition.
- Use instanced geometry or BufferGeometry attributes; avoid one React component per particle.
- Animate attributes in a render loop, not React state at frame frequency.
- Use bounded delta time and pause or reduce work when offscreen.
- Coordinate particle motion with camera, lighting, and typography.
- Design transformations as continuous trajectories with coherent flow, not abrupt random reassignment.
- Use depth, size attenuation, opacity, and restrained trails to establish spatial hierarchy.

## Scroll choreography
- Map scroll progress to a small number of authored states.
- Use smooth interpolation and reversible progress.
- Avoid pinning the entire page or hijacking native scrolling unless the design clearly requires it.
- Keep text and controls readable above the effect.

## Performance and accessibility
- Cap device pixel ratio and particle count on mobile.
- Respect prefers-reduced-motion with a stable still composition.
- Provide a non-WebGL fallback and handle context loss.
- Dispose geometries, materials, render targets, and listeners.
- Measure frame time; do not claim 60fps without measurement.
