"use client";

import CountUp from "./bits/CountUp";

// A real number that counts up once when it comes into view. The end value
// is always the number code decided. Reduced motion shows it at once.
export function Count({ to, className = "" }: { to: number; className?: string }) {
  return <CountUp to={to} duration={1.1} separator="," className={className} />;
}
