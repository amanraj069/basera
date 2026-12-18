import type { ReactNode } from "react";
import { Vignette } from "@/components/home/Vignettes";

// The replay page's own scene, drawn in the same hand as the home page
// steps: ink lines, white fills, one blue accent and the far city.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...INK, strokeWidth: 1.6 } as const;
const SOFT = { ...INK, stroke: "var(--line-strong)", strokeWidth: 1.6 } as const;
const FILL = "var(--surface)";

const BLOCKS: [number, number, number][] = [
  [24, 16, 34],
  [46, 20, 52],
  [262, 18, 40],
  [286, 16, 28],
];
const SNOW: [number, number][] = [
  [40, 40],
  [110, 26],
  [180, 48],
  [290, 90],
  [150, 78],
];

// A quiet street: the van parked under a lamp, the logbook closed.
function Quiet() {
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden="true">
      {BLOCKS.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={150 - h} width={w} height={h} rx="2" fill="var(--line)" opacity="0.75" />
          <rect x={x + 4} y={150 - h + 6} width="3" height="4" fill="var(--glow)" opacity="0.9" />
          {h > 38 && (
            <rect
              x={x + w - 8}
              y={150 - h + 18}
              width="3"
              height="4"
              fill="var(--glow)"
              opacity="0.7"
            />
          )}
        </g>
      ))}
      <path
        d="M250 26 a13 13 0 1 0 11 19 a10.5 10.5 0 0 1 -11 -19 Z"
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
          style={{ animationDelay: `${-i * 0.9}s` }}
        />
      ))}
      {/* The street lamp and its light. */}
      <path d="M234 72 L204 150 H264 Z" fill="var(--glow)" opacity="0.35" className="vig-warm" />
      <path d="M214 150 V70 Q214 60 224 60 H232" {...INK} />
      <path d="M226 60 H242 L246 72 H222 Z" fill={FILL} {...INK} />
      <path d="M12 150 H308" {...INK} />
      <path d="M30 162 H62 M184 162 H216" {...SOFT} />
      {/* The van, parked for the night. */}
      <path d="M170 128 L196 122 V142 Z" fill="var(--glow)" opacity="0.5" className="vig-warm" />
      <rect x="70" y="104" width="96" height="40" rx="8" fill={FILL} {...INK} />
      <rect x="72" y="128" width="92" height="6" fill="var(--brand)" />
      <rect x="134" y="112" width="24" height="16" rx="3" fill="var(--brand-tint)" {...THIN} />
      <rect x="82" y="112" width="18" height="12" rx="3" fill="var(--brand-tint)" {...THIN} />
      <rect x="106" y="112" width="18" height="12" rx="3" fill="var(--brand-tint)" {...THIN} />
      <circle cx="166" cy="132" r="3" fill="var(--glow)" {...THIN} />
      <circle cx="94" cy="146" r="9" fill="var(--text)" />
      <circle cx="146" cy="146" r="9" fill="var(--text)" />
      <circle cx="94" cy="146" r="3" fill={FILL} />
      <circle cx="146" cy="146" r="3" fill={FILL} />
      {/* The logbook, closed, leaning on the van. */}
      <rect x="40" y="126" width="24" height="24" rx="3" fill="var(--brand)" {...INK} />
      <rect x="45" y="132" width="14" height="5" rx="1.5" fill={FILL} />
      <path d="M46 143 H58" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

export type SceneId = "quiet" | "plan" | "bed" | "tally";

// The pale tile every scene sits on. The caller sets its size.
export function SceneTile({ scene, className = "" }: { scene: SceneId; className?: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)] ${className}`}
    >
      {scene === "quiet" ? <Quiet /> : <Vignette id={scene} />}
    </div>
  );
}

export const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";

// A scene, a line of plain words and one way on. Used for the empty and
// error states of the replay. Inside a panel it sits centred with no frame.
export function SceneState({
  scene,
  small = false,
  inside = false,
  role,
  children,
  action,
}: {
  scene: SceneId;
  small?: boolean;
  inside?: boolean;
  role?: "alert";
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role={role}
      className={
        inside
          ? "m-auto flex flex-col items-center gap-4 p-6 text-center"
          : `${PANEL} flex items-center gap-6 p-5 max-sm:flex-col max-sm:items-start`
      }
    >
      <SceneTile
        scene={scene}
        className={
          small
            ? "h-[90px] w-[160px] rounded-control"
            : "aspect-[16/9] w-[280px] max-w-full rounded-panel"
        }
      />
      <div className={`flex min-w-0 flex-col gap-3 ${inside ? "items-center" : "items-start"}`}>
        <p className={`type-body-sm max-w-[34em] ${role ? "text-text" : "text-text-2"}`}>
          {children}
        </p>
        {action}
      </div>
    </div>
  );
}
