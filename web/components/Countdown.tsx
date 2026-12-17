"use client";

import { useEffect, useState } from "react";

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// "Reroutes in 07:42". Turns escalated under a minute. Screen readers hear it
// only at 5 minutes, 1 minute and zero.
export function Countdown({ deadline, label }: { deadline: string; label: string }) {
  const end = new Date(deadline).getTime();
  const [left, setLeft] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(ms);
      const s = Math.ceil(ms / 1000);
      if (s === 300) setSaid(`${label} 5 minutes`);
      if (s === 60) setSaid(`${label} 1 minute`);
      if (s === 0) setSaid(`${label} now`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end, label]);
  const urgent = left !== null && left < 60_000;
  return (
    <span className="type-body-sm inline-flex items-baseline gap-2" data-testid="countdown">
      <span className="text-text-2">{label}</span>
      <span
        className={`font-mono font-[500] tabular-nums ${urgent ? "text-escalated" : "text-text"}`}
      >
        {left === null ? "--:--" : mmss(left)}
      </span>
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
