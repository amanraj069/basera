"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { Horizon, StarField } from "./Space";

// A dark night panel set in from the page edges. Two star fields at
// different distances drift at their own pace as the page scrolls and lean
// a little toward the pointer, the horizon rises, and in the hero the words
// lift away. Still when reduced motion is on.
export function NightFrame({
  children,
  id,
  outer = "",
  hero = false,
  horizon = true,
  className = "",
}: {
  children: ReactNode;
  id?: string;
  outer?: string;
  hero?: boolean;
  horizon?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: hero ? ["start start", "end start"] : ["start end", "end start"],
  });
  const farY = useTransform(scrollYProgress, [0, 1], hero ? [0, 60] : [-30, 30]);
  const nearY = useTransform(scrollYProgress, [0, 1], hero ? [0, 170] : [-80, 80]);
  const planetY = useTransform(scrollYProgress, [0, 1], hero ? [0, -70] : [40, -40]);
  const wordsY = useTransform(scrollYProgress, [0, 1], hero ? [0, -120] : [0, 0]);
  const wordsOpacity = useTransform(scrollYProgress, [0, 0.55], hero ? [1, 0] : [1, 1]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 20, mass: 0.8 });
  const sy = useSpring(py, { stiffness: 60, damping: 20, mass: 0.8 });
  const farX = useTransform(sx, (v) => v * 6);
  const nearX = useTransform(sx, (v) => v * 16);
  const farShift = useTransform(sy, (v) => v * 4);
  const nearShift = useTransform(sy, (v) => v * 10);
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  return (
    <div className={`px-3 ${outer}`}>
      <section
        ref={ref}
        id={id}
        onPointerMove={onMove}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
        className={`relative isolate mx-auto max-w-[1440px] scroll-mt-20 overflow-hidden rounded-[20px] border border-frame-line bg-frame text-on-frame ${className}`}
      >
        <motion.div className="absolute inset-0" style={still ? undefined : { y: farY }}>
          <motion.div
            className="absolute inset-0"
            style={still ? undefined : { x: farX, y: farShift }}
          >
            <StarField count={110} maxTop={80} seed={1} />
          </motion.div>
        </motion.div>
        <motion.div className="absolute inset-0" style={still ? undefined : { y: nearY }}>
          <motion.div
            className="absolute inset-0"
            style={still ? undefined : { x: nearX, y: nearShift }}
          >
            <StarField count={28} maxTop={72} seed={7} />
          </motion.div>
        </motion.div>
        {horizon && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
            style={still ? undefined : { y: planetY }}
          >
            <Horizon />
          </motion.div>
        )}
        <motion.div
          className="relative z-10 flex h-full flex-col"
          style={still ? undefined : { y: wordsY, opacity: wordsOpacity }}
        >
          {children}
        </motion.div>
      </section>
    </div>
  );
}
