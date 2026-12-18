"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";

// One beat of a scripted demo. With a target the cursor travels to the
// element marked data-c="target", presses it, and the stage moves on. Without
// one the stage moves on by itself. hold is the pause after the beat.
export interface Beat {
  target?: string;
  hold: number;
}

const TRAVEL = 700;
const PRESS = 160;

// Plays the beats once per run. Stage counts the beats done so far, so a
// mock draws stage 0 as its first picture and beats.length as its last.
// Reduced motion jumps straight to the last picture.
export function useDemo(beats: Beat[], run: number, playing: boolean, onDone?: () => void) {
  const still = useReducedMotion();
  const [stage, setStage] = useState(still ? beats.length : 0);
  const [target, setTarget] = useState<string | null>(null);
  const [pressing, setPressing] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (still) {
      setStage(beats.length);
      return;
    }
    setStage(0);
    setTarget(null);
    setPressing(false);
    if (!playing) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    let t = 600;
    beats.forEach((b, i) => {
      if (b.target) {
        const name = b.target;
        at(t, () => setTarget(name));
        t += TRAVEL;
        at(t, () => setPressing(true));
        t += PRESS;
        at(t, () => {
          setPressing(false);
          setStage(i + 1);
        });
      } else {
        at(t, () => setStage(i + 1));
      }
      t += b.hold;
    });
    at(t, () => {
      setTarget(null);
      done.current?.();
    });
    return () => timers.forEach(clearTimeout);
  }, [beats, run, playing, still]);

  return { stage, target, pressing, still };
}

// The time one run of the beats takes, for the tab's progress line.
export function demoLength(beats: Beat[]) {
  return beats.reduce((t, b) => t + (b.target ? TRAVEL + PRESS : 0) + b.hold, 600);
}

// A pointer that glides to the target inside the frame and presses it.
// It rests in the lower right corner between demos.
export function DemoCursor({
  frame,
  target,
  pressing,
}: {
  frame: RefObject<HTMLElement | null>;
  target: string | null;
  pressing: boolean;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [ripple, setRipple] = useState(0);
  const [shown, setShown] = useState(false);
  const shownRef = useRef(false);
  shownRef.current = shown;

  useLayoutEffect(() => {
    const box = frame.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    if (!target) {
      setShown(false);
      return;
    }
    const el = box.querySelector<HTMLElement>(`[data-c="${target}"]`);
    if (!el) return;
    const e = el.getBoundingClientRect();
    const tx = e.left - r.left + Math.min(e.width * 0.55, e.width - 10);
    const ty = e.top - r.top + e.height * 0.55;
    // Coming back after a rest, it fades in a short way off the target.
    if (!shownRef.current) {
      x.jump(Math.min(tx + 60, r.width - 24));
      y.jump(Math.min(ty + 70, r.height - 24));
    }
    setShown(true);
    const ease = [0.45, 0, 0.2, 1] as const;
    animate(x, tx, { duration: TRAVEL / 1000, ease });
    animate(y, ty, { duration: TRAVEL / 1000, ease });
  }, [target, frame, x, y]);

  useEffect(() => {
    if (pressing) setRipple((n) => n + 1);
  }, [pressing]);

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-20"
      style={{ x, y }}
      initial={false}
      animate={{ opacity: shown ? 1 : 0 }}
      transition={{ duration: 0.25 }}
    >
      {ripple > 0 && (
        <motion.span
          key={ripple}
          className="absolute -top-5 -left-5 size-10 rounded-full border-2 border-brand"
          initial={{ scale: 0.3, opacity: 0.8 }}
          animate={{ scale: 1.3, opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      )}
      <motion.svg
        width="22"
        height="22"
        viewBox="0 0 22 22"
        className="drop-shadow-[0_2px_4px_rgba(5,8,11,0.3)]"
        animate={{ scale: pressing ? 0.82 : 1 }}
        transition={{ duration: 0.12 }}
        style={{ transformOrigin: "3px 2px" }}
      >
        <path
          d="M3 2 L3 17.5 L7.2 13.6 L10 20 L12.8 18.8 L10.1 12.6 L15.8 12.6 Z"
          fill="#0d1318"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </motion.svg>
    </motion.div>
  );
}

// Counts up to a number once on is true, for tallies and free beds.
export function CountTo({ value, on, from = 0 }: { value: number; on: boolean; from?: number }) {
  const [n, setN] = useState(on ? value : from);
  const still = useReducedMotion();
  useEffect(() => {
    if (!on) {
      setN(from);
      return;
    }
    if (still) {
      setN(value);
      return;
    }
    const c = animate(from, value, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => c.stop();
  }, [on, value, from, still]);
  return <>{n}</>;
}

// Types a line out once on is true. The full line is always in the page for
// screen readers, the typed part is what shows.
export function Typed({ text, on, speed = 34 }: { text: string; on: boolean; speed?: number }) {
  const [len, setLen] = useState(on ? text.length : 0);
  const still = useReducedMotion();
  useEffect(() => {
    if (!on) {
      setLen(0);
      return;
    }
    if (still) {
      setLen(text.length);
      return;
    }
    setLen(0);
    const id = setInterval(() => {
      setLen((l) => {
        if (l >= text.length) {
          clearInterval(id);
          return l;
        }
        return l + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [on, text, still, speed]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, len)}
        {on && len < text.length && (
          <span className="ml-px inline-block h-[1em] w-px translate-y-[2px] animate-pulse bg-text" />
        )}
      </span>
    </>
  );
}
