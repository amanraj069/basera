"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Vignette } from "@/components/home/Vignettes";

// Three more scenes in the same hand as the home page steps: ink lines,
// white fills and one blue accent, drawn on a 320 by 180 board.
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

function Snow({ at }: { at: [number, number][] }) {
  return (
    <>
      {at.map(([x, y], i) => (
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
    </>
  );
}

function Skyline({ at, base = 160 }: { at: [number, number, number][]; base?: number }) {
  return (
    <g>
      {at.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={base - h} width={w} height={h} rx="2" fill="var(--line)" opacity="0.75" />
          <rect x={x + 4} y={base - h + 6} width="3" height="4" fill="var(--glow)" opacity="0.9" />
          {h > 40 && (
            <rect
              x={x + w - 8}
              y={base - h + 18}
              width="3"
              height="4"
              fill="var(--glow)"
              opacity="0.7"
            />
          )}
        </g>
      ))}
    </g>
  );
}

function Moon({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y} a13 13 0 1 0 11 19 a10.5 10.5 0 0 1 -11 -19 Z`}
      fill="var(--glow)"
      {...THIN}
    />
  );
}

// A small six armed crystal, for the cold mark.
function Crystal({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x - 7} ${y} H${x + 7} M${x - 3.5} ${y - 6} L${x + 3.5} ${y + 6} M${x + 3.5} ${y - 6} L${x - 3.5} ${y + 6}`}
      stroke="var(--brand)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  );
}

// The evening reading: a thermometer below the cold mark, a weather box
// in the snow and the city behind.
function Cold() {
  return (
    <>
      <Skyline
        at={[
          [236, 18, 52],
          [258, 22, 76],
          [284, 18, 40],
        ]}
      />
      <Moon x={262} y={22} />
      <Snow
        at={[
          [30, 30],
          [128, 22],
          [208, 46],
          [300, 96],
          [166, 18],
        ]}
      />
      <path d="M12 160 H308" {...INK} />
      {/* The thermometer, its mercury low. */}
      <rect x="70" y="22" width="22" height="104" rx="11" fill={FILL} {...INK} />
      <path d="M81 124 V100" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round" />
      <g className="vig-drop">
        <path d="M81 100 V96" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round" />
      </g>
      <circle cx="81" cy="136" r="18" fill="var(--brand)" {...INK} />
      <path d="M72 130 Q74 124 80 123" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
      {[38, 52, 66, 98, 112].map((y) => (
        <path key={y} d={`M98 ${y} H${y % 28 === 10 ? 110 : 106}`} {...THIN} />
      ))}
      {/* The cold mark the reading is held against. */}
      <path d="M98 84 H148" {...SOFT} strokeDasharray="4 5" />
      <Crystal x={160} y={84} />
      {/* A weather box on its pole, snow on top. */}
      <path d="M198 124 V160 M186 160 H210" {...INK} />
      <rect x="176" y="84" width="44" height="40" rx="4" fill={FILL} {...INK} />
      <path d="M184 96 H212 M184 104 H212 M184 112 H212" {...THIN} />
      <path
        d="M172 86 Q176 74 188 78 Q198 70 208 78 Q220 74 224 86 Z"
        fill={FILL}
        {...THIN}
        strokeWidth={1.8}
      />
      <path d="M20 160 Q34 150 48 160" fill={FILL} {...INK} />
    </>
  );
}

// One made bed with a folded blanket at its foot.
function MadeBed({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 104 V160 M114 124 V160" {...INK} strokeWidth={3} />
      <rect x="3" y="136" width="109" height="10" rx="3" fill={FILL} {...INK} />
      <rect x="6" y="120" width="104" height="18" rx="6" fill={FILL} {...INK} />
      <ellipse cx="28" cy="117" rx="18" ry="7" fill={FILL} {...INK} />
      <rect x="62" y="107" width="40" height="14" rx="3" fill="var(--brand)" {...INK} />
      <path
        d="M68 112 H96 M68 116 H96"
        stroke={FILL}
        strokeWidth="1.4"
        opacity="0.6"
        strokeLinecap="round"
      />
    </g>
  );
}

// A shelter room late in the evening, the beds made and still empty.
function Beds() {
  return (
    <>
      <path d="M12 160 H308" {...INK} />
      {/* The window, the cold outside. */}
      <rect x="214" y="16" width="74" height="60" rx="6" fill="var(--frame)" {...INK} />
      <path d="M251 16 V76 M214 46 H288" {...SOFT} />
      <circle cx="270" cy="32" r="6" fill="var(--glow)" />
      {[
        [226, 28],
        [238, 60],
        [262, 56],
        [276, 66],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="var(--glow)" opacity="0.8" />
      ))}
      <path d="M208 78 H294" {...INK} />
      {/* A lamp, warm. */}
      <path d="M150 8 V22" {...THIN} />
      <circle cx="150" cy="40" r="26" fill="var(--glow)" opacity="0.4" className="vig-warm" />
      <path d="M136 36 Q150 14 164 36 Z" fill={FILL} {...INK} />
      {/* The clock, at ten. */}
      <circle cx="60" cy="44" r="16" fill={FILL} {...INK} />
      <path d="M60 44 V33" {...THIN} />
      <path d="M60 44 L52.5 39.5" {...INK} stroke="var(--brand)" />
      <circle cx="60" cy="44" r="1.8" fill="var(--text)" />
      <MadeBed x={36} />
      <MadeBed x={170} />
    </>
  );
}

// At a stop: the van waits with its lights on, a crew member offers a
// blanket and the person says yes.
function Stop() {
  return (
    <>
      <Skyline
        at={[
          [14, 18, 54],
          [36, 20, 34],
        ]}
      />
      <Moon x={150} y={16} />
      <Snow
        at={[
          [96, 24],
          [200, 30],
          [296, 60],
          [124, 60],
        ]}
      />
      <path d="M12 160 H308" {...INK} />
      {/* The van, lights on. */}
      <path
        d="M96 138 L168 126 V160 H96 Z"
        fill="var(--glow)"
        opacity="0.35"
        className="vig-warm"
      />
      <path d="M28 120 H76 V150 H28 Z" fill={FILL} {...INK} />
      <path d="M76 128 H90 L98 140 V150 H76 Z" fill="var(--brand)" {...INK} />
      <path d="M36 128 H50 V136 H36 Z M56 128 H68 V136 H56 Z" fill="var(--brand-tint)" {...THIN} />
      <path d="M28 142 H76" {...THIN} stroke="var(--brand)" />
      <circle cx="42" cy="152" r="7" fill="var(--text)" />
      <circle cx="84" cy="152" r="7" fill="var(--text)" />
      <circle cx="42" cy="152" r="2.4" fill={FILL} />
      <circle cx="84" cy="152" r="2.4" fill={FILL} />
      {/* A crew member, holding out a folded blanket. */}
      <path
        d="M158 160 V134 Q158 116 170 116 Q182 116 182 134 V160 Z"
        fill="var(--brand)"
        {...INK}
      />
      <circle cx="170" cy="104" r="8" fill={FILL} {...INK} />
      <path d="M180 128 L196 132" {...INK} />
      <rect x="194" y="124" width="22" height="12" rx="3" fill="var(--brand-tint)" {...INK} />
      <path d="M198 130 H212" {...THIN} stroke="var(--brand)" />
      {/* Someone sitting, wrapped in a blanket. */}
      <path d="M236 160 Q232 132 248 128 Q266 132 264 160 Z" fill="var(--brand-tint)" {...INK} />
      <circle cx="249" cy="120" r="8" fill={FILL} {...INK} />
      <path d="M241 118 Q249 108 257 118 Z" fill="var(--brand)" {...THIN} />
      <path d="M276 160 Q288 148 302 160" fill={FILL} {...INK} />
      {/* Their answer. */}
      <g className="vig-pop">
        <rect x="252" y="62" width="44" height="32" rx="10" fill={FILL} {...INK} />
        <path d="M262 94 L258 104 L272 94 Z" fill={FILL} {...INK} />
        <path d="M262 93 H272" stroke={FILL} strokeWidth="3" />
        <path d="M265 78 l6 6 l11 -12" {...INK} stroke="var(--brand)" strokeWidth={2.8} />
      </g>
    </>
  );
}

const LOCAL = { cold: Cold, beds: Beds, stop: Stop };

// The morning scene works its rays out with sines, and the server and the
// browser round those differently. Draw it after the page has mounted.
function AfterMount({ id }: { id: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(true), []);
  return shown ? <Vignette id={id} /> : null;
}

// One scene by name: the three drawn here, or one from the home page steps.
export function Scene({ id }: { id: string }) {
  const Local = LOCAL[id as keyof typeof LOCAL];
  if (!Local) return id === "tally" ? <AfterMount id={id} /> : <Vignette id={id} />;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden="true">
      <Local />
    </svg>
  );
}

// The pale tile a scene sits on. Keep it 16 by 9 so the drawing fills it.
export function SceneTile({ id, className = "" }: { id: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-[10px] bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)] ${className}`}
    >
      <Scene id={id} />
    </div>
  );
}
