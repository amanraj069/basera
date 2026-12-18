import type { CSSProperties, ReactNode } from "react";

// One small scene for each step of the night: ink lines, white fills and a
// blue accent on a pale tile, with the city behind. Each has a quiet motion.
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

// The far city: a few quiet blocks with lit windows.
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

function Pin({
  x,
  y,
  s = 1,
  children,
}: {
  x: number;
  y: number;
  s?: number;
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C-14 -16 -16 -30 0 -36 C16 -30 14 -16 0 0 Z" fill="var(--brand)" {...INK} />
      <circle cx="0" cy="-23" r="5" fill={FILL} />
      {children}
    </g>
  );
}

function Report() {
  return (
    <>
      <Skyline
        at={[
          [206, 20, 46],
          [230, 16, 70],
          [250, 24, 38],
          [280, 18, 58],
        ]}
      />
      <Moon x={262} y={22} />
      <Snow
        at={[
          [34, 26],
          [108, 18],
          [214, 40],
          [296, 84],
          [190, 16],
        ]}
      />
      <path d="M12 160 H308" {...INK} />
      {/* A street lamp and its light. */}
      <path d="M58 60 L26 160 H92 Z" fill="var(--glow)" opacity="0.35" />
      <path d="M44 160 V54 Q44 42 56 42 H64" {...INK} />
      <path d="M58 42 H78 L82 56 H54 Z" fill={FILL} {...INK} />
      {/* Someone sitting under it, wrapped in a blanket. */}
      <path d="M62 160 Q58 132 74 128 Q92 132 90 160 Z" fill="var(--brand-tint)" {...INK} />
      <circle cx="75" cy="120" r="8" fill={FILL} {...INK} />
      <path d="M67 118 Q75 108 83 118 Z" fill="var(--brand)" {...THIN} />
      {/* The phone, with a small map and the pin going down. */}
      <rect x="130" y="16" width="80" height="146" rx="14" fill={FILL} {...INK} />
      <rect x="137" y="30" width="66" height="98" rx="5" fill="var(--brand-tint)" />
      <path d="M137 84 H203 M160 30 V128 M137 116 L203 58" stroke={FILL} strokeWidth="5" />
      <rect x="166" y="36" width="14" height="10" rx="2" fill="var(--line)" />
      <rect x="184" y="92" width="14" height="12" rx="2" fill="var(--line)" />
      <rect x="142" y="94" width="12" height="14" rx="2" fill="var(--line)" />
      <path d="M160 23 H180" {...THIN} />
      <rect x="143" y="136" width="54" height="14" rx="7" fill="var(--text)" />
      <path d="M160 143 H180" stroke={FILL} strokeWidth="2" strokeLinecap="round" />
      <circle
        cx="170"
        cy="100"
        r="13"
        fill="none"
        stroke="var(--brand)"
        strokeWidth="1.6"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      <ellipse
        cx="170"
        cy="101"
        rx="9"
        ry="2.6"
        fill="var(--text)"
        opacity="0.18"
        className="vig-shadow"
      />
      <g className="vig-drop">
        <Pin x={170} y={100} s={0.85} />
      </g>
      <path d="M226 160 Q240 146 256 152 Q270 142 288 160" fill={FILL} {...INK} />
    </>
  );
}

function Plan() {
  return (
    <>
      <Moon x={28} y={18} />
      <Snow
        at={[
          [84, 22],
          [150, 30],
          [300, 110],
          [216, 20],
        ]}
      />
      {/* City blocks under the route. */}
      {[
        [20, 62, 34, 22],
        [62, 58, 26, 26],
        [104, 70, 30, 20],
        [226, 104, 30, 24],
        [264, 110, 34, 20],
        [150, 36, 26, 18],
      ].map(([x, y, w, h]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={w}
          height={h}
          rx="4"
          fill="var(--line)"
          opacity="0.6"
        />
      ))}
      {/* The road, and the route drawn on it. */}
      <path
        d="M10 146 H140 C196 146 206 68 262 68 H310"
        stroke={FILL}
        strokeWidth="26"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M10 146 H140 C196 146 206 68 262 68 H310"
        stroke="var(--line-strong)"
        strokeWidth="26"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      <path
        d="M10 146 H140 C196 146 206 68 262 68 H310"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeDasharray="7 8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Two stops on the way. */}
      <g className="vig-pop" style={delay(0)}>
        <Pin x={112} y={132} s={0.7} />
      </g>
      <g className="vig-pop" style={delay(0.6)}>
        <Pin x={196} y={96} s={0.7} />
      </g>
      {/* The shelter at the end: snow on the roof, a lit window. */}
      <circle cx="270" cy="44" r="26" fill="var(--glow)" opacity="0.35" className="vig-warm" />
      <path d="M246 46 V66 H294 V46" fill={FILL} {...INK} />
      <path d="M240 48 L270 20 L300 48 Z" fill="var(--brand)" {...INK} />
      <path
        d="M252 37 L270 20 L288 37 Q280 34 276 38 Q270 33 264 38 Q258 34 252 37 Z"
        fill={FILL}
        {...THIN}
      />
      <rect x="254" y="51" width="12" height="10" rx="2" fill="var(--glow)" {...THIN} />
      <path d="M276 66 V56 Q276 51 281 51 Q286 51 286 56 V66" fill="var(--brand-tint)" {...THIN} />
      {/* The van, lights on. */}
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
    </>
  );
}

function Briefing() {
  return (
    <>
      <Snow
        at={[
          [26, 30],
          [300, 30],
          [200, 20],
        ]}
      />
      {/* The briefing, with each number checked. */}
      <rect x="40" y="26" width="118" height="140" rx="10" fill="var(--line)" opacity="0.7" />
      <rect x="34" y="18" width="118" height="140" rx="10" fill={FILL} {...INK} />
      <path d="M50 38 H98" {...INK} stroke="var(--brand)" strokeWidth={3.4} />
      <rect x="112" y="31" width="26" height="14" rx="7" fill="var(--brand-tint)" {...THIN} />
      {[62, 82, 102, 122].map((y, i) => (
        <g key={y}>
          <path
            d={`M50 ${y} H${i === 3 ? 96 : 116}`}
            {...SOFT}
            strokeWidth={2.4}
            pathLength={1}
            className="vig-write"
            style={delay(i * 0.45)}
          />
          <g className="vig-pop" style={delay(0.5 + i * 0.45)}>
            <circle
              cx="134"
              cy={y}
              r="6.5"
              fill="var(--sheltered-tint)"
              {...THIN}
              stroke="var(--sheltered)"
            />
            <path d={`M130.6 ${y} l2.4 2.6 l4.2 -5`} {...THIN} stroke="var(--sheltered)" />
          </g>
        </g>
      ))}
      <path d="M50 142 H76" {...SOFT} />
      {/* Read aloud in the van. */}
      <rect x="182" y="46" width="112" height="88" rx="16" fill={FILL} {...INK} />
      <path d="M204 134 L198 150 L222 134 Z" fill={FILL} {...INK} />
      <path d="M204 133 H222" stroke={FILL} strokeWidth="3" />
      <path d="M198 82 H208 L220 72 V108 L208 98 H198 Z" fill="var(--brand)" {...INK} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${232 + i * 10} ${90 - [8, 16, 10, 20, 12, 6][i]!} V${90 + [8, 16, 10, 20, 12, 6][i]!}`}
          {...INK}
          stroke="var(--brand)"
          strokeWidth={3.4}
          className="vig-wave"
          style={delay(i * 0.14)}
        />
      ))}
    </>
  );
}

function Bed() {
  return (
    <>
      {/* The shelter wall, a window with the cold outside. */}
      <path d="M12 160 H308" {...INK} />
      <rect x="214" y="18" width="74" height="60" rx="6" fill="var(--frame)" {...INK} />
      <path d="M251 18 V78 M214 48 H288" {...SOFT} />
      <circle cx="270" cy="34" r="6" fill="var(--glow)" />
      {[
        [226, 30],
        [238, 62],
        [262, 58],
        [276, 68],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="var(--glow)" opacity="0.8" />
      ))}
      <path d="M208 80 H294" {...INK} />
      {/* A lamp, warm. */}
      <path d="M150 8 V22" {...THIN} />
      <circle cx="150" cy="40" r="26" fill="var(--glow)" opacity="0.4" className="vig-warm" />
      <path d="M136 36 Q150 14 164 36 Z" fill={FILL} {...INK} />
      {/* The bed, taken. */}
      <path d="M36 92 V160 M276 118 V160" {...INK} strokeWidth={3} />
      <rect x="40" y="132" width="232" height="12" rx="3" fill={FILL} {...INK} />
      <rect x="44" y="116" width="226" height="18" rx="6" fill={FILL} {...INK} />
      <ellipse cx="78" cy="112" rx="26" ry="9" fill={FILL} {...INK} />
      <circle cx="84" cy="98" r="13" fill={FILL} {...INK} />
      <path d="M72 94 Q84 78 96 94 Z" fill="var(--brand)" {...INK} />
      <circle cx="84" cy="80" r="2.6" fill={FILL} {...THIN} />
      <path d="M79 101 q3 2.4 6 0" {...THIN} />
      <path d="M98 118 Q104 92 150 94 Q224 96 262 112 V132 H98 Z" fill="var(--brand)" {...INK} />
      <path
        d="M118 104 Q170 96 240 112 M112 118 Q170 108 256 124"
        stroke={FILL}
        strokeWidth="1.6"
        fill="none"
        opacity="0.55"
        strokeLinecap="round"
      />
      {/* Shoes left by the bed. */}
      <path
        d="M186 160 q0 -8 8 -8 h8 q6 0 6 8 Z M212 160 q0 -8 8 -8 h8 q6 0 6 8 Z"
        fill={FILL}
        {...THIN}
      />
      {["z", "z", "Z"].map((z, i) => (
        <text
          key={i}
          x={108 + i * 11}
          y={76 - i * 11}
          fontSize={10 + i * 4}
          fontWeight="700"
          fill="var(--brand)"
          className="vig-z"
          style={delay(i * 0.5)}
        >
          {z}
        </text>
      ))}
    </>
  );
}

function Tally() {
  return (
    <>
      {/* Morning comes up over the city. */}
      <g className="vig-rays" style={{ transformOrigin: "236px 150px" }}>
        {[...Array(7)].map((_, i) => {
          const a = Math.PI + (i * Math.PI) / 6;
          const p = (r: number) => `${236 + Math.cos(a) * r} ${150 + Math.sin(a) * r}`;
          return (
            <path key={i} d={`M${p(50)} L${p(i % 2 ? 60 : 66)}`} {...INK} stroke="var(--waiting)" />
          );
        })}
      </g>
      <path d="M194 150 A42 42 0 0 1 278 150 Z" fill="var(--glow)" {...INK} />
      <Skyline
        base={150}
        at={[
          [176, 16, 30],
          [284, 18, 44],
        ]}
      />
      <path d="M12 150 H308" {...INK} />
      <path d="M196 162 H224 M240 162 H276" {...SOFT} />
      {/* The count on a clipboard. */}
      <rect x="46" y="30" width="112" height="134" rx="10" fill="var(--line)" opacity="0.7" />
      <rect x="40" y="24" width="112" height="134" rx="10" fill={FILL} {...INK} />
      <rect x="72" y="15" width="48" height="18" rx="6" fill="var(--brand)" {...INK} />
      <circle cx="96" cy="24" r="2.6" fill={FILL} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${60 + i * 11} 50 V80`} {...INK} strokeWidth={2.8} />
      ))}
      <path
        d="M54 76 L100 54"
        {...INK}
        strokeWidth={2.8}
        stroke="var(--brand)"
        pathLength={1}
        className="vig-strike"
      />
      <path d="M114 50 V80 M125 50 V80" {...INK} strokeWidth={2.8} />
      {/* What happened to the people found. */}
      <path d="M56 98 H136" {...SOFT} />
      {[
        ["var(--sheltered)", 30],
        ["var(--refused)", 30],
        ["var(--escalated)", 44],
      ].map(([c, w], i) => (
        <g key={i}>
          <rect x="56" y={108 + i * 14} width="6" height="6" rx="1.5" fill={c as string} />
          <rect
            x="68"
            y={108 + i * 14}
            width={w as number}
            height="6"
            rx="3"
            fill={c as string}
            opacity="0.85"
          />
        </g>
      ))}
      {/* A pencil, put down. */}
      <g transform="rotate(-24 150 132)">
        <rect x="126" y="128" width="52" height="9" rx="2" fill={FILL} {...THIN} />
        <path d="M126 128 L116 132.5 L126 137 Z" fill="var(--brand)" {...THIN} />
        <path d="M168 128 V137" {...THIN} />
      </g>
    </>
  );
}

const SCENES = { report: Report, plan: Plan, briefing: Briefing, bed: Bed, tally: Tally };

export function Vignette({ id }: { id: string }) {
  const Scene = SCENES[id as keyof typeof SCENES];
  if (!Scene) return null;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden="true">
      <Scene />
    </svg>
  );
}
