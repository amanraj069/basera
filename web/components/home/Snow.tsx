"use client";

import PixelSnow from "../bits/PixelSnow";

// Slow snow behind the night frames. Still when reduced motion is on.
export function Snow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <PixelSnow
        color="#dceaf5"
        variant="round"
        density={0.09}
        speed={0.3}
        wind={0.12}
        flakeSize={0.42}
        pixelSize={2}
        glow={0.25}
        twinkle={0.08}
        opacity={0.5}
        mouseInteraction={false}
      />
    </div>
  );
}

// The cold horizon at the foot of a night frame.
export function Horizon() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] w-full"
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
    >
      <defs>
        <radialGradient id="horizon-glow" cx="50%" cy="100%" r="62%">
          <stop offset="0%" stopColor="#5fa3d1" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#5fa3d1" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#5fa3d1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="horizon-rim" x1="0" x2="1">
          <stop offset="0%" stopColor="#8cc0e0" stopOpacity="0" />
          <stop offset="50%" stopColor="#bfe0f5" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#8cc0e0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="300" fill="url(#horizon-glow)" />
      <path d="M -80 300 Q 600 70 1280 300 Z" fill="#04080b" />
      <path
        d="M -80 300 Q 600 70 1280 300"
        fill="none"
        stroke="url(#horizon-rim)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
