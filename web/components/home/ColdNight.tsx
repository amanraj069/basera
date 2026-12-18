// A person waiting out a cold night on a kerb under a street lamp, with a
// lit shelter in the distance. Flat shapes and ink lines in the site's own
// colours. They shiver, their breath mists and snow falls.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

// Fresh snow reads the same in both themes.
const SNOWCAP = "#eef4f9";

const SNOW: [number, number, number, number][] = [
  [60, 40, 2.2, 0],
  [130, 70, 1.6, 1.6],
  [210, 30, 2, 3.1],
  [270, 90, 1.5, 0.8],
  [330, 130, 2.2, 2.4],
  [400, 60, 1.7, 4],
  [180, 110, 1.4, 5.2],
  [30, 150, 1.8, 3.6],
  [250, 160, 1.6, 1.2],
];

export function ColdNight({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 340"
      className={className}
      fill="none"
      role="img"
      aria-label="A person sitting outside on a cold night, wrapped in a blanket, with a shelter in the distance"
    >
      <defs>
        <linearGradient id="cold-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="cold-ground" cx="0.5" cy="0.3" r="0.6">
          <stop offset="0" stopColor="var(--surface-sunken)" />
          <stop offset="1" stopColor="var(--surface-sunken)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cold-halo">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.8" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
        <mask id="cold-moon">
          <circle cx="368" cy="62" r="24" fill="#fff" />
          <circle cx="380" cy="54" r="22" fill="#000" />
        </mask>
      </defs>
      {/* A soft backdrop that holds the scene. */}
      <path
        d="M34 150 C 30 80 110 30 220 30 C 340 30 414 86 414 166 C 414 250 350 300 222 300 C 98 300 38 236 34 150 Z"
        fill="var(--brand-tint)"
        opacity="0.7"
      />
      {/* The city, far behind. */}
      <g fill="var(--line)" opacity="0.8">
        <rect x="236" y="214" width="18" height="86" rx="2" />
        <rect x="258" y="190" width="22" height="110" rx="2" />
        <rect x="384" y="206" width="16" height="94" rx="2" />
        <rect x="404" y="228" width="14" height="72" rx="2" />
        <rect x="24" y="232" width="16" height="68" rx="2" />
      </g>
      {/* Sky: a soft moon. */}
      <circle cx="368" cy="62" r="24" fill="var(--glow)" mask="url(#cold-moon)" />

      {/* The shelter, far off, its window lit. */}
      <g {...INK} strokeWidth={2}>
        <path d="M298 296 V246 H372 V296" fill="var(--surface)" />
        <path d="M290 250 L335 214 L380 250 Z" fill="var(--brand)" />
        <path
          d="M294 247 L335 214 L376 247 Q366 247 360 241 Q350 243 344 235 Q338 239 330 233 Q322 241 312 240 Q304 247 294 247 Z"
          fill={SNOWCAP}
          strokeWidth={1.4}
        />
        <rect x="324" y="256" width="22" height="18" rx="3" fill="var(--glow)" />
        <path d="M335 256 V274 M324 265 H346" strokeWidth={1.4} />
        <path d="M306 296 V276 Q306 270 312 270 Q318 270 318 276 V296" fill="var(--brand-tint)" />
      </g>
      <circle cx="335" cy="265" r="26" fill="var(--glow)" opacity="0.25" className="cold-glow" />

      {/* Ground. */}
      <ellipse cx="220" cy="306" rx="214" ry="22" fill="url(#cold-ground)" />
      <path
        d="M30 300 Q70 290 110 296 Q160 288 220 294 Q290 288 340 295 Q380 290 410 300 Z"
        fill={SNOWCAP}
        {...INK}
        strokeWidth={1.6}
      />

      {/* The street lamp and its pool of light. */}
      <circle cx="87" cy="112" r="30" fill="url(#cold-halo)" className="cold-glow" />
      <path d="M86 118 L30 300 H170 Z" fill="url(#cold-light)" />
      <ellipse cx="100" cy="300" rx="78" ry="9" fill="var(--glow)" opacity="0.45" />
      <g {...INK}>
        <path d="M62 300 V112 Q62 100 74 100 H86" />
        <path d="M78 100 H96 L100 116 H74 Z" fill="var(--surface)" />
        <path d="M56 300 H68" />
      </g>

      {/* The low wall they sit on. */}
      <rect x="104" y="262" width="138" height="38" rx="6" fill="var(--line)" {...INK} />
      <path
        d="M150 262 V300 M196 262 V300"
        {...INK}
        strokeWidth={1.4}
        stroke="var(--line-strong)"
      />
      <path
        d="M102 266 Q104 257 114 259 Q122 253 132 258 Q140 255 146 259 M196 259 Q206 253 216 258 Q226 254 234 259 Q244 258 244 266"
        fill={SNOWCAP}
        {...INK}
        strokeWidth={1.6}
      />

      {/* The person, shivering. */}
      <g className="cold-shiver">
        {/* Legs and feet. */}
        <path d="M156 262 V292 M178 262 V292" {...INK} strokeWidth={9} stroke="var(--text)" />
        <path d="M150 296 H162 M172 296 H184" {...INK} strokeWidth={6} />
        {/* Blanket around the body. */}
        <path
          d="M140 192 Q124 232 134 264 H208 Q218 230 200 192 Q170 178 140 192 Z"
          fill="var(--brand-tint)"
          {...INK}
        />
        <path d="M154 202 Q162 232 156 260 M188 202 Q182 230 190 260" {...INK} strokeWidth={1.6} />
        {/* Arms held tight. */}
        <path d="M144 220 Q170 236 198 220" {...INK} />
        {/* Head, closed eyes, scarf and woollen cap. */}
        <circle cx="170" cy="170" r="19" fill="var(--surface)" {...INK} />
        <path d="M161 173 q3 2.5 6 0 M174 173 q3 2.5 6 0" {...INK} strokeWidth={1.8} />
        <path d="M150 166 Q151 144 170 142 Q190 144 190 166 Z" fill="var(--brand)" {...INK} />
        <circle cx="170" cy="138" r="5" fill="var(--brand)" {...INK} />
        <path d="M152 186 Q170 196 188 186" {...INK} strokeWidth={7} stroke="var(--brand)" />
      </g>

      {/* Shiver marks at the shoulders. */}
      <g className="cold-marks" {...INK} strokeWidth={2} stroke="var(--text-3)">
        <path d="M128 196 q-6 6 0 12 M120 190 q-9 10 0 22" />
        <path d="M212 196 q6 6 0 12 M220 190 q9 10 0 22" />
      </g>

      {/* Breath in the cold. */}
      <g className="cold-breath" fill="var(--glow)" stroke="var(--line-strong)" strokeWidth={1.4}>
        <circle cx="200" cy="176" r="5" />
        <circle cx="210" cy="168" r="7" />
        <circle cx="222" cy="158" r="9" />
      </g>

      {/* Falling snow. */}
      {SNOW.map(([x, y, r, d], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="var(--brand)"
          opacity="0.35"
          className="cold-snow"
          style={{ animationDelay: `-${d}s` }}
        />
      ))}
    </svg>
  );
}
