"use client";

import { useEffect, useRef } from "react";

// Wheel distance that builds up at the end of the page. Normal scrolling stays
// under DEAD, so about 80% of the name shows. A hard scroll builds past FULL
// and shows all of it.
const DEAD = 260;
const FULL = 1100;
// How quickly that built up effort fades, in milliseconds.
const FADE_MS = 320;
// The spring that carries the name up and back. Close to critically damped.
const STIFFNESS = 150;
const DAMPING = 24;

// The big wordmark at the end of the page. About 80% of its height shows.
// Scrolling hard past the end lifts the rest into view. When the scroll
// stops, the name springs back down on its own.
export function FooterMark() {
  const mark = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = mark.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let effort = 0;
    let pos = 0;
    let vel = 0;
    let last = 0;
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      effort *= Math.exp(-(dt * 1000) / FADE_MS);
      // The hidden part is 0.16em tall.
      const max = parseFloat(getComputedStyle(el).fontSize) * 0.16;
      const t = Math.min(1, Math.max(0, (effort - DEAD) / (FULL - DEAD)));
      const target = max * (t * t * (3 - 2 * t));
      vel += ((target - pos) * STIFFNESS - vel * DAMPING) * dt;
      pos = Math.min(max, Math.max(0, pos + vel * dt));
      el.style.transform = `translate3d(0,${-pos}px,0)`;
      if (effort > 0.5 || Math.abs(target - pos) > 0.05 || Math.abs(vel) > 0.05) {
        frame = requestAnimationFrame(tick);
      } else {
        effort = 0;
        pos = 0;
        vel = 0;
        el.style.transform = "";
        frame = 0;
      }
    };
    const run = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onWheel = (e: WheelEvent) => {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      if (!atEnd) {
        effort = 0;
        return;
      }
      if (e.deltaY > 0) effort += e.deltaY;
      else effort *= 0.5;
      run();
    };
    addEventListener("wheel", onWheel, { passive: true });
    return () => {
      removeEventListener("wheel", onWheel);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative h-[calc(0.64em+clamp(48px,7vw,96px))] overflow-hidden text-[clamp(88px,19vw,280px)]">
      <p
        ref={mark}
        className="footer-mark pt-[clamp(48px,7vw,96px)] text-center font-display leading-[0.8] font-[600] tracking-[-0.065em] will-change-transform"
      >
        basera
      </p>
    </div>
  );
}
