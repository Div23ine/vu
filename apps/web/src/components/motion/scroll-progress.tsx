'use client';

import { motion, useScroll, useSpring } from 'motion/react';
import './motion.css';

/**
 * `ScrollProgress` — a 3px brand reading-progress bar fixed under the sticky
 * header. Purely decorative (aria-hidden) and mapped 1:1 to the scrollbar
 * position: it moves only when the user moves. Under `MotionConfig
 * reducedMotion="user"` (set in the marketing layout) the smoothing spring
 * collapses and the bar simply tracks position — still a functional indicator,
 * never a source of uninvited motion.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });

  return <motion.div aria-hidden="true" className="vv-scroll-progress" style={{ scaleX }} />;
}
