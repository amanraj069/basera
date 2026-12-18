"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import { Horizon, Snow } from "./Snow";

// A night sky frame, set in from the page edges. The sky, the horizon and the
// words move at different speeds as the page scrolls, so the frame has depth.
// The hero frame lifts its words away as it leaves. Still with reduced motion.
export function NightFrame({
  children,
  id,
  outer = "",
  hero = false,
  horizon = true,
}: {
  children: ReactNode;
  id?: string;
  outer?: string;
  hero?: boolean;
  horizon?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: hero ? ["start start", "end start"] : ["start end", "end start"],
  });
  const skyY = useTransform(scrollYProgress, [0, 1], hero ? [0, 140] : [-50, 50]);
  const horizonY = useTransform(scrollYProgress, [0, 1], hero ? [0, -60] : [30, -30]);
  const wordsY = useTransform(scrollYProgress, [0, 1], hero ? [0, 90] : [0, 0]);
  const wordsOpacity = useTransform(scrollYProgress, [0, 0.75], hero ? [1, 0] : [1, 1]);

  return (
    <div className={`px-3 sm:px-4 ${outer}`}>
      <section
        ref={ref}
        id={id}
        className="relative isolate mx-auto max-w-[1400px] scroll-mt-20 overflow-hidden rounded-band border border-frame-line bg-frame text-on-frame"
      >
        <motion.div
          className="absolute -inset-y-24 inset-x-0"
          style={still ? undefined : { y: skyY }}
        >
          <Snow />
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_-8%,rgba(120,180,222,0.22),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)] bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:56px_56px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_42%_at_50%_45%,rgba(6,11,16,0.7),transparent)]"
        />
        {horizon && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 -bottom-16 top-0"
            style={still ? undefined : { y: horizonY }}
          >
            <Horizon />
          </motion.div>
        )}
        <motion.div
          className="relative"
          style={still ? undefined : { y: wordsY, opacity: wordsOpacity }}
        >
          {children}
        </motion.div>
      </section>
    </div>
  );
}
