"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import { StarField } from "./home/Space";

// The night frame from the home page, smaller, at the top of every content
// page. The stars drift slower than the page and the words lift as it
// scrolls away. Still when reduced motion is on.
export function NightBand({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const starsY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const wordsY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const wordsOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);
  return (
    <div className="px-3 pt-3">
      <section
        ref={ref}
        className="frame-scope relative isolate mx-auto max-w-[1440px] overflow-hidden rounded-band border border-frame-line bg-frame text-text"
      >
        <motion.div className="absolute inset-0" style={still ? undefined : { y: starsY }}>
          <StarField count={70} maxTop={92} seed={3} />
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-180px] left-1/2 h-[300px] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(140,192,224,0.16),transparent)]"
        />
        <motion.div
          className="relative z-10"
          style={still ? undefined : { y: wordsY, opacity: wordsOpacity }}
        >
          {children}
        </motion.div>
      </section>
    </div>
  );
}
