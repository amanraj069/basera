import type { CSSProperties } from "react";
import { Vignette } from "@/components/home/Vignettes";

// The same drawing style as the home page scenes: ink lines, white fills,
// one blue accent on a pale tile.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...INK, strokeWidth: 1.6 } as const;
const FILL = "var(--surface)";

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

const SNOW: [number, number][] = [
  [40, 24],
  [128, 40],
  [204, 22],
  [292, 70],
];
const CITY: [number, number, number][] = [
  [196, 18, 40],
  [218, 16, 62],
  [240, 22, 34],
];

// A van pulls up to the shelter, its door open and the light on.
function Arrival() {
  return (
    <>
      {CITY.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={160 - h} width={w} height={h} rx="2" fill="var(--line)" opacity="0.75" />
          <rect x={x + 4} y={166 - h} width="3" height="4" fill="var(--glow)" opacity="0.9" />
          {h > 40 && (
            <rect x={x + w - 8} y={178 - h} width="3" height="4" fill="var(--glow)" opacity="0.7" />
          )}
        </g>
      ))}
      <path
        d="M150 18 a13 13 0 1 0 11 19 a10.5 10.5 0 0 1 -11 -19 Z"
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
      {/* A snow drift at the kerb, behind the van. */}
      <path d="M262 160 Q276 148 290 154 Q300 148 308 160" fill={FILL} {...INK} />
      <path d="M12 160 H308" {...INK} />
      {/* The door light on the ground. */}
      <path
        d="M88 160 L112 160 L176 172 H70 Z"
        fill="var(--glow)"
        opacity="0.35"
        className="vig-warm"
      />
      {/* The shelter: snow on the roof, a lit window, the door open. */}
      <path d="M28 84 V160 H132 V84" fill={FILL} {...INK} />
      <path d="M18 88 L80 34 L142 88 Z" fill="var(--brand)" {...INK} />
      <path
        d="M50 60 L80 34 L110 60 Q98 54 92 62 Q80 52 68 62 Q62 54 50 60 Z"
        fill={FILL}
        {...THIN}
      />
      <rect x="42" y="102" width="26" height="22" rx="3" fill="var(--glow)" {...THIN} />
      <path d="M55 102 V124 M42 113 H68" {...THIN} />
      <path d="M88 160 V112 Q88 102 100 102 Q112 102 112 112 V160" fill="var(--glow)" {...INK} />
      <path d="M112 108 L124 114 V160 H112 Z" fill="var(--brand-tint)" {...THIN} />
      {/* A sign by the door with a small bed on it. */}
      <path d="M150 160 V128" {...INK} />
      <rect x="138" y="110" width="24" height="18" rx="3" fill={FILL} {...INK} />
      <path
        d="M143 123 V115 M143 120 H157 V123 M147 120 V117 H154 V120"
        {...THIN}
        stroke="var(--brand)"
      />
      {/* The van, coming in from the right. */}
      <g transform="translate(330 3.5) scale(-1 1)">
        <g className="vig-drive">
          <path d="M86 138 L112 132 V150 Z" fill="var(--glow)" opacity="0.6" />
          <path d="M22 122 H68 V148 H22 Z" fill={FILL} {...INK} />
          <path d="M68 130 H82 L90 140 V148 H68 Z" fill="var(--brand)" {...INK} />
          <path
            d="M30 130 H44 V138 H30 Z M50 130 H60 V138 H50 Z"
            fill="var(--brand-tint)"
            {...THIN}
          />
          <path d="M22 142 H68" {...THIN} stroke="var(--brand)" />
          <circle cx="36" cy="150" r="6.5" fill="var(--text)" />
          <circle cx="78" cy="150" r="6.5" fill="var(--text)" />
          <circle cx="36" cy="150" r="2.2" fill={FILL} />
          <circle cx="78" cy="150" r="2.2" fill={FILL} />
        </g>
      </g>
    </>
  );
}

export type SceneId = "plan" | "briefing" | "bed" | "arrival";

// One drawing for a head or an empty state. The home page scenes are reused
// and the arrival scene lives here.
export function Scene({ id }: { id: SceneId }) {
  if (id !== "arrival") return <Vignette id={id} />;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden="true">
      <Arrival />
    </svg>
  );
}
