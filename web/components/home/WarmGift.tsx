// A stack of folded blankets and a winter jacket on a collection table, with
// a shelter lit in the distance. Same hand as the cold night drawing.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...INK, strokeWidth: 1.6 } as const;
const SNOWCAP = "#eef4f9";

const SNOW: [number, number, number, number][] = [
  [56, 52, 2, 0],
  [120, 88, 1.5, 1.4],
  [196, 40, 2.1, 2.8],
  [262, 70, 1.5, 0.6],
  [330, 44, 2, 3.4],
  [396, 110, 1.7, 2],
  [88, 150, 1.6, 4.4],
  [372, 170, 1.5, 1],
];

// One folded blanket: a soft slab with a fold line and two stripes.
function Blanket({ y, w, fill }: { y: number; w: number; fill: string }) {
  const x = 150 - w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height="30" rx="13" fill={fill} {...INK} />
      <path d={`M${x + 14} ${y + 15} H${x + w - 20}`} {...THIN} opacity="0.55" />
      <path
        d={`M${x + w - 34} ${y + 2} V${y + 28} M${x + w - 24} ${y + 2} V${y + 28}`}
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.75"
      />
    </g>
  );
}

export function WarmGift({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 340"
      className={className}
      fill="none"
      role="img"
      aria-label="Folded blankets and a winter jacket on a table, ready to go to a shelter"
    >
      <defs>
        <radialGradient id="gift-halo">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
        <mask id="gift-moon">
          <circle cx="76" cy="66" r="22" fill="#fff" />
          <circle cx="88" cy="58" r="20" fill="#000" />
        </mask>
      </defs>
      <path
        d="M28 160 C 26 84 104 34 218 34 C 338 34 412 88 412 168 C 412 250 348 300 220 300 C 96 300 32 240 28 160 Z"
        fill="var(--brand-tint)"
        opacity="0.7"
      />
      {/* The city and a lit shelter, far behind. */}
      <g fill="var(--line)" opacity="0.8">
        <rect x="286" y="150" width="20" height="92" rx="2" />
        <rect x="312" y="126" width="26" height="116" rx="2" />
        <rect x="344" y="162" width="18" height="80" rx="2" />
      </g>
      <circle cx="76" cy="66" r="22" fill="var(--glow)" mask="url(#gift-moon)" opacity="0.9" />
      <circle cx="372" cy="214" r="34" fill="url(#gift-halo)" />
      <g>
        <path d="M346 214 L372 192 L398 214" fill="var(--brand)" {...INK} />
        <path
          d="M350 211 Q372 190 394 211"
          stroke={SNOWCAP}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="352" y="214" width="40" height="28" fill="var(--surface)" {...INK} />
        <rect x="366" y="222" width="12" height="12" rx="2" fill="var(--glow)" {...THIN} />
      </g>

      {/* The table. */}
      <ellipse cx="220" cy="262" rx="170" ry="10" fill="var(--surface-sunken)" />
      <path d="M52 242 H388" {...INK} />
      <path d="M78 242 V268 M362 242 V268" {...INK} />
      <path d="M60 242 Q110 232 150 242" stroke={SNOWCAP} strokeWidth="5" strokeLinecap="round" />

      {/* The blankets, with the top one settling. */}
      <Blanket y={210} w={150} fill="var(--surface)" />
      <Blanket y={180} w={138} fill="var(--brand-tint)" />
      <g className="vig-drop">
        <Blanket y={150} w={126} fill="var(--surface)" />
      </g>

      {/* The jacket, on a hanger: long sleeves, a collar, a zip and quilting. */}
      <g>
        <path d="M278 122 v-7 q0 -9 9 -9 q8 0 8 7" {...THIN} />
        <path
          d="M257 134 Q238 138 234 158 L227 214 L244 217 L251 166 Z"
          fill="var(--brand)"
          {...INK}
        />
        <path
          d="M299 134 Q318 138 322 158 L329 214 L312 217 L305 166 Z"
          fill="var(--brand)"
          {...INK}
        />
        <path
          d="M228 206 L245 209 M328 206 L311 209"
          {...THIN}
          stroke="var(--surface)"
          opacity="0.6"
        />
        <path
          d="M257 134 Q266 128 278 128 Q290 128 299 134 L307 152 L306 238 L250 238 L249 152 Z"
          fill="var(--brand)"
          {...INK}
        />
        <path
          d="M250 172 H306 M250 194 H306 M250 216 H306"
          stroke="var(--surface)"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.4"
        />
        <path d="M278 146 V238" {...THIN} stroke="var(--surface)" opacity="0.75" />
        <path d="M250 230 H306" {...THIN} stroke="var(--surface)" opacity="0.6" />
        <path d="M258 202 l8 8 M298 202 l-8 8" {...THIN} stroke="var(--surface)" opacity="0.6" />
        <path
          d="M263 131 Q278 122 293 131 L286 148 L278 142 L270 148 Z"
          fill="var(--surface)"
          {...THIN}
        />
      </g>

      {/* A tag on the stack, so it reads as a bundle. */}
      <g>
        <path d="M92 196 L106 190" {...THIN} />
        <rect
          x="70"
          y="194"
          width="26"
          height="18"
          rx="4"
          fill="var(--surface)"
          {...THIN}
          transform="rotate(-12 83 203)"
        />
        <path d="M77 204 H89" {...THIN} transform="rotate(-12 83 203)" opacity="0.6" />
      </g>

      <g fill="var(--glow)">
        {SNOW.map(([cx, cy, r, d]) => (
          <circle
            key={`${cx}-${cy}`}
            className="vig-snow"
            cx={cx}
            cy={cy}
            r={r}
            style={{ animationDelay: `${d}s` }}
          />
        ))}
      </g>
    </svg>
  );
}
