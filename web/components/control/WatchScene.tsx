import { useId, type CSSProperties } from "react";

// The officer's desk at night, drawn like the home page scenes: ink lines,
// white fills and one blue accent. The dot on the route is the only motion.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...INK, strokeWidth: 1.6 } as const;
const SOFT = { ...INK, stroke: "var(--line-strong)", strokeWidth: 1.6 } as const;
const FILL = "var(--surface)";

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

const SKYLINE: [number, number, number][] = [
  [28, 14, 22],
  [46, 12, 32],
  [84, 14, 18],
];
const SNOW: [number, number][] = [
  [32, 30],
  [54, 38],
  [99, 28],
  [72, 62],
];

export function WatchScene() {
  const clip = `watch${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x="20" y="18" width="84" height="64" rx="6" />
        </clipPath>
      </defs>
      {/* The window, with the city and the snow outside. */}
      <rect x="20" y="18" width="84" height="64" rx="6" fill={FILL} />
      <g clipPath={`url(#${clip})`}>
        {SKYLINE.map(([x, w, h]) => (
          <g key={x}>
            <rect x={x} y={82 - h} width={w} height={h} rx="2" fill="var(--line)" opacity="0.75" />
            <rect x={x + 4} y={82 - h + 6} width="3" height="4" fill="var(--glow)" opacity="0.9" />
          </g>
        ))}
        <path
          d="M80 22 a13 13 0 1 0 11 19 a10.5 10.5 0 0 1 -11 -19 Z"
          fill="var(--glow)"
          {...THIN}
        />
        {SNOW.map(([x, y], i) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={i % 2 ? 1.6 : 2.4}
            fill={FILL}
            stroke="var(--line-strong)"
            strokeWidth="1"
            className="vig-snow"
            style={delay(-i * 0.9)}
          />
        ))}
      </g>
      <path d="M62 18 V82 M20 52 H104" {...THIN} />
      <rect x="20" y="18" width="84" height="64" rx="6" {...INK} />
      {/* The desk. */}
      <path d="M40 150 V180 M280 150 V180" {...SOFT} />
      <path d="M12 150 H308" {...INK} />
      {/* The monitor, showing tonight's route. */}
      <path d="M194 126 V150 M174 150 H214" {...INK} />
      <rect x="128" y="40" width="132" height="86" rx="8" fill={FILL} {...INK} />
      <rect x="136" y="48" width="116" height="70" rx="4" fill="var(--brand-tint)" />
      <rect x="142" y="54" width="34" height="26" rx="2" fill="var(--line)" />
      <rect x="192" y="96" width="52" height="16" rx="2" fill="var(--line)" />
      <rect x="222" y="72" width="24" height="11" rx="2" fill="var(--line)" />
      <path d="M136 88 H252 M184 48 V118" stroke={FILL} strokeWidth="5" />
      <path
        d="M148 104 Q176 96 190 78 T238 62"
        stroke="var(--brand)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
      <circle cx="148" cy="104" r="5" fill="var(--text)" stroke={FILL} strokeWidth="2" />
      <path d="M232 61 V68 H244 V61 L238 55 Z" fill={FILL} {...THIN} />
      <path d="M229.5 62 L238 54 L246.5 62" {...THIN} />
      <circle cx="190" cy="78" r="4" fill="var(--brand)" className="vig-wave" />
      {/* A mug, still warm. */}
      <path d="M97 122 q-3 -4 0 -8 q3 -4 0 -8 M105 122 q3 -4 0 -8" {...SOFT} />
      <path d="M110 133 a6 6 0 0 1 0 12" {...THIN} />
      <rect x="92" y="128" width="18" height="22" rx="3" fill="var(--brand)" {...INK} />
      {/* The clock, a little before ten. */}
      <circle cx="286" cy="120" r="12" fill={FILL} {...THIN} />
      <path d="M286 120 L280.5 116.5 M286 120 V112" {...THIN} />
    </svg>
  );
}
