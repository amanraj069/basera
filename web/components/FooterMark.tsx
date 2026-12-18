"use client";

import { useEffect, useRef } from "react";

// The big wordmark at the end of the page. About 80% of its height shows.
// Pulling past the end of the page lifts the rest into view, then it eases
// back down.
export function FooterMark() {
  const mark = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = mark.current;
    if (!el) return;
    let pull = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      if (!atEnd || e.deltaY <= 0) return;
      // The hidden part is 0.16em tall.
      const max = parseFloat(getComputedStyle(el).fontSize) * 0.16;
      pull = Math.min(max, pull + e.deltaY * 0.3);
      el.style.transition = "transform 80ms linear";
      el.style.transform = `translateY(${-pull}px)`;
      clearTimeout(timer);
      timer = setTimeout(() => {
        pull = 0;
        el.style.transition = "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)";
        el.style.transform = "translateY(0)";
      }, 220);
    };
    addEventListener("wheel", onWheel, { passive: true });
    return () => {
      removeEventListener("wheel", onWheel);
      clearTimeout(timer);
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
