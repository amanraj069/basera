"use client";

import { useEffect, useState } from "react";

const format = (d: Date) =>
  d.toLocaleTimeString("en-GB", { hour12: false, timeZone: "Asia/Kolkata" });

// IST clock, ticking each second without animation.
export function LiveClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    setNow(format(new Date()));
    const id = setInterval(() => setNow(format(new Date())), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="type-mono inline-flex min-w-[96px] gap-1" data-testid="live-clock">
      <span>{now ?? "--:--:--"}</span>
      <span className="text-text-2">IST</span>
    </span>
  );
}
