// A medal on a ribbon for the first three places on the leaderboard.
// Drawn as one small picture: two ribbon tails, a rimmed disc and the place.

const METAL = {
  1: { hi: "#F6E08A", mid: "#D9B13B", lo: "#9C7614", ink: "#5A4208" },
  2: { hi: "#F1F4F7", mid: "#B4BEC9", lo: "#77828F", ink: "#39424C" },
  3: { hi: "#EBC3A3", mid: "#BC8358", lo: "#7E5233", ink: "#49290F" },
} as const;

export function Medal({ place, className = "" }: { place: 1 | 2 | 3; className?: string }) {
  const m = METAL[place];
  const id = `medal-${place}`;
  return (
    <svg
      viewBox="0 0 40 48"
      width="40"
      height="48"
      className={className}
      role="img"
      aria-label={`Place ${place}`}
    >
      <defs>
        <linearGradient id={`${id}-face`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={m.hi} />
          <stop offset="0.5" stopColor={m.mid} />
          <stop offset="1" stopColor={m.lo} />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0.8" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor={m.hi} />
          <stop offset="1" stopColor={m.lo} />
        </linearGradient>
      </defs>
      {/* The ribbon, two tails that cross behind the disc. */}
      <path d="M9 0h8l6 17h-8z" fill="var(--color-brand)" />
      <path d="M31 0h-8l-6 17h8z" fill="var(--color-brand)" opacity="0.78" />
      <path d="M12.2 0h2.2l6 17h-2.2z" fill="#fff" opacity="0.35" />
      <path d="M27.8 0h-2.2l-6 17h2.2z" fill="#fff" opacity="0.28" />
      {/* The loop that holds the disc. */}
      <rect x="16" y="15" width="8" height="5" rx="1.5" fill={m.lo} />
      {/* The disc. */}
      <circle cx="20" cy="32" r="14.5" fill={`url(#${id}-rim)`} />
      <circle cx="20" cy="32" r="12" fill={`url(#${id}-face)`} />
      <circle cx="20" cy="32" r="9.5" fill="none" stroke={m.lo} strokeOpacity="0.45" />
      {/* A soft shine across the top left. */}
      <path
        d="M10.2 28.5a10.6 10.6 0 0 1 8-7.2"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <text
        x="20"
        y="36.6"
        textAnchor="middle"
        fontSize="13"
        fontWeight="600"
        fill={m.ink}
        style={{ fontFamily: "var(--font-display, inherit)" }}
      >
        {place}
      </text>
    </svg>
  );
}
