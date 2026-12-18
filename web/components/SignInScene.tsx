// The sign in drawing: one pickup, start to finish, on a loop. A van comes
// down a Delhi street under a flyover, stops for a person waiting in the
// cold under a lamp, and carries them to a lit shelter where a bed is
// confirmed. Flat shapes and ink lines in the site's own colours.
const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...INK, strokeWidth: 1.6 } as const;
const SNOWCAP = "#eef4f9";

// The loop is 14 seconds. Every moving part keys off the same clock.
const CSS = `
.si * { transform-box: fill-box; }
.si-van { animation: si-van 14s infinite; }
@keyframes si-van {
  0% { transform: translateX(-130px); animation-timing-function: cubic-bezier(.3,0,.2,1); }
  20%, 36% { transform: translateX(186px); animation-timing-function: cubic-bezier(.5,0,.2,1); }
  56%, 76% { transform: translateX(352px); animation-timing-function: cubic-bezier(.6,0,.7,.4); }
  100% { transform: translateX(700px); }
}
.si-wheel { transform-origin: center; animation: si-wheel 14s infinite; }
@keyframes si-wheel {
  0% { transform: rotate(0); animation-timing-function: cubic-bezier(.3,0,.2,1); }
  20%, 36% { transform: rotate(900deg); animation-timing-function: cubic-bezier(.5,0,.2,1); }
  56%, 76% { transform: rotate(1380deg); animation-timing-function: cubic-bezier(.6,0,.7,.4); }
  100% { transform: rotate(2400deg); }
}
.si-person { animation: si-person 14s infinite; }
@keyframes si-person {
  0%, 23% { opacity: 1; transform: translateX(0); }
  30%, 92% { opacity: 0; transform: translateX(26px); }
  97%, 100% { opacity: 1; transform: translateX(0); }
}
.si-shiver { animation: si-shiver .32s ease-in-out infinite alternate; }
@keyframes si-shiver { from { transform: translateX(-.8px); } to { transform: translateX(.8px); } }
.si-breath { animation: si-breath 3.2s ease-out infinite; }
@keyframes si-breath {
  0% { opacity: 0; transform: translate(0,0) scale(.5); }
  30% { opacity: .8; }
  100% { opacity: 0; transform: translate(12px,-16px) scale(1.3); }
}
.si-rider { animation: si-rider 14s infinite; }
@keyframes si-rider { 0%, 28% { opacity: 0; } 32%, 60% { opacity: 1; } 64%, 100% { opacity: 0; } }
.si-guest { animation: si-guest 14s infinite; }
@keyframes si-guest {
  0%, 60% { opacity: 0; transform: translateX(-22px); }
  68% { opacity: 1; transform: translateX(0); }
  78% { opacity: 1; transform: translateX(0); }
  84%, 100% { opacity: 0; transform: translateX(8px); }
}
.si-warm { animation: si-warm 14s infinite; }
@keyframes si-warm { 0%, 62% { opacity: .35; } 74%, 94% { opacity: 1; } 100% { opacity: .35; } }
.si-tick { transform-origin: center; animation: si-tick 14s infinite; }
@keyframes si-tick {
  0%, 70% { opacity: 0; transform: translateY(8px) scale(.6); }
  75% { opacity: 1; transform: translateY(0) scale(1.08); }
  78%, 92% { opacity: 1; transform: translateY(0) scale(1); }
  97%, 100% { opacity: 0; transform: translateY(-6px) scale(1); }
}
.si-snow { animation: si-snow 11s linear infinite; }
@keyframes si-snow {
  0% { transform: translate(0,0); opacity: 0; }
  8% { opacity: .9; }
  90% { opacity: .9; }
  100% { transform: translate(-50px,860px); opacity: 0; }
}
}
.si-star { animation: si-star 3.4s ease-in-out infinite; }
@keyframes si-star { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
.si-win { animation: si-star 5s ease-in-out infinite; }
.si-lamp { animation: si-lamp 6s ease-in-out infinite; }
@keyframes si-lamp { 0%, 100% { opacity: .5; } 50% { opacity: .68; } 52% { opacity: .4; } 54% { opacity: .68; } }
.si-smoke { animation: si-smoke 4.5s ease-out infinite; }
@keyframes si-smoke {
  0% { opacity: 0; transform: translate(0,0) scale(.6); }
  25% { opacity: .7; }
  100% { opacity: 0; transform: translate(10px,-34px) scale(1.5); }
}
@media (prefers-reduced-motion: reduce) {
  .si * { animation: none !important; }
  .si-van { transform: translateX(352px); }
  .si-person, .si-rider { opacity: 0; }
  .si-guest, .si-tick, .si-warm { opacity: 1; }
}
`;

// Snow across the whole panel, not just the middle: x, size, delay, seconds.
// The numbers come from the index, so the server and the browser agree.
const SNOW: [number, number, number, number][] = Array.from({ length: 44 }, (_, i) => [
  ((i * 151) % 1100) - 270,
  1.3 + ((i * 7) % 5) * 0.28,
  ((i * 37) % 120) / 10,
  9 + ((i * 13) % 6),
]);
// Stars across the whole sky: x, y, delay.
const STARS: [number, number, number][] = Array.from({ length: 22 }, (_, i) => [
  ((i * 197) % 1060) - 250,
  ((i * 83) % 330) - 210,
  ((i * 29) % 34) / 10,
]);
// Far towers: x, top, width, then the lit windows as [dx, dy, delay].
const TOWERS: [number, number, number, [number, number, number][]][] = [
  [
    20,
    196,
    34,
    [
      [8, 14, 0.4],
      [20, 40, 2.2],
    ],
  ],
  [62, 164, 28, [[8, 20, 1.5]]],
  [
    228,
    150,
    38,
    [
      [9, 16, 0.9],
      [23, 44, 3.1],
      [9, 70, 2],
    ],
  ],
  [276, 186, 26, [[8, 18, 2.6]]],
  [
    338,
    172,
    32,
    [
      [10, 22, 1.1],
      [20, 52, 3.6],
    ],
  ],
  [530, 180, 26, [[8, 16, 0.2]]],
  [-262, 186, 30, [[9, 18, 1.8]]],
  [
    -214,
    158,
    36,
    [
      [8, 22, 0.5],
      [22, 56, 2.9],
    ],
  ],
  [-150, 192, 28, [[9, 16, 3.3]]],
  [-96, 170, 32, [[8, 30, 1.2]]],
  [-40, 200, 26, []],
  [
    590,
    162,
    34,
    [
      [9, 20, 2.4],
      [20, 48, 0.8],
    ],
  ],
  [644, 190, 28, [[8, 18, 3]]],
  [700, 168, 36, [[10, 26, 1.4]]],
  [760, 196, 30, [[9, 14, 2]]],
  [818, 176, 32, []],
];

export function SignInScene({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="80 0 560 400"
      className={`si overflow-visible ${className}`}
      fill="none"
      role="img"
      aria-label="A van picks up a person waiting in the cold under a street lamp and takes them to a lit night shelter"
    >
      <style>{CSS}</style>
      <defs>
        <radialGradient id="si-halo">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.75" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="si-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="si-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.8" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </linearGradient>
        <mask id="si-moon">
          <circle cx="462" cy="70" r="26" fill="#fff" />
          <circle cx="475" cy="61" r="24" fill="#000" />
        </mask>
      </defs>

      {/* The sky: a moon with a halo, and a few stars. */}
      <circle cx="462" cy="70" r="54" fill="url(#si-halo)" opacity="0.5" />
      <circle cx="462" cy="70" r="26" fill="var(--glow)" mask="url(#si-moon)" />
      <g fill="var(--glow)">
        {STARS.map(([x, y, d]) => (
          <path
            key={`${x}-${y}`}
            className="si-star"
            style={{ animationDelay: `${d}s` }}
            d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`}
          />
        ))}
      </g>

      {/* The city, far behind, with a few windows still lit. */}
      {TOWERS.map(([x, top, w, wins]) => (
        <g key={x}>
          <rect
            x={x}
            y={top}
            width={w}
            height={312 - top}
            rx="2"
            fill="var(--line)"
            opacity="0.75"
          />
          {wins.map(([dx, dy, d]) => (
            <rect
              key={`${dx}-${dy}`}
              className="si-win"
              style={{ animationDelay: `${d}s` }}
              x={x + dx}
              y={top + dy}
              width="5"
              height="7"
              rx="1"
              fill="var(--glow)"
            />
          ))}
        </g>
      ))}

      {/* The flyover, with snow on its rail. */}
      <g>
        <path
          d="M-500 262 L-10 236 Q280 200 570 236 L1060 262 V276 L570 250 Q280 214 -10 250 L-500 276 Z"
          fill="var(--surface)"
          {...INK}
        />
        <path
          d="M-500 262 L-10 236 Q280 200 570 236 L1060 262"
          stroke={SNOWCAP}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M-500 262 L-10 236 Q280 200 570 236 L1060 262" {...THIN} />
        {[216, 396].map((x) => (
          <g key={x}>
            <path
              d={`M${x - 9} ${x === 216 ? 219 : 222} V312 M${x + 9} ${x === 216 ? 219 : 222} V312`}
              {...INK}
            />
            <path
              d={`M${x - 9} ${x === 216 ? 219 : 222} H${x + 9} V312 H${x - 9} Z`}
              fill="var(--surface)"
              opacity="0.9"
            />
            <path d={`M${x - 14} 312 H${x + 14}`} {...INK} />
          </g>
        ))}
      </g>

      {/* The street: a kerb, the road and its markings. */}
      <path d="M-500 312 H1060" {...INK} />
      <path d="M-500 356 H1060" {...THIN} opacity="0.5" />
      <path
        d="M20 336 H60 M110 336 H150 M200 336 H240 M290 336 H330 M380 336 H420 M470 336 H510"
        {...THIN}
        opacity="0.3"
      />

      {/* The shelter: snow on the roof, a chimney, a lit window and door. */}
      <g>
        <circle cx="478" cy="270" r="70" fill="url(#si-halo)" className="si-warm" />
        <rect x="496" y="216" width="12" height="22" fill="var(--surface)" {...INK} />
        <g fill="var(--line)">
          <circle className="si-smoke" cx="502" cy="208" r="5" />
          <circle className="si-smoke" style={{ animationDelay: "1.5s" }} cx="502" cy="208" r="4" />
          <circle className="si-smoke" style={{ animationDelay: "3s" }} cx="502" cy="208" r="6" />
        </g>
        <rect x="436" y="250" width="88" height="62" fill="var(--surface)" {...INK} />
        <path d="M424 254 L480 208 L536 254 Z" fill="var(--brand)" {...INK} />
        <path
          d="M452 231 L480 208 L508 231 Q498 226 492 233 Q480 224 468 233 Q462 226 452 231 Z"
          fill={SNOWCAP}
          {...THIN}
        />
        <rect x="446" y="266" width="24" height="20" rx="3" fill="var(--glow)" {...THIN} />
        <rect
          x="446"
          y="266"
          width="24"
          height="20"
          rx="3"
          fill="var(--glow)"
          className="si-warm"
        />
        <path d="M458 266 V286 M446 276 H470" {...THIN} />
        <path
          d="M484 312 V280 Q484 270 495 270 Q506 270 506 280 V312"
          fill="var(--glow)"
          {...INK}
        />
        <path d="M506 276 L516 281 V312 H506 Z" fill="var(--brand-tint)" {...THIN} />
        {/* The sign: a small bed. */}
        <path d="M418 312 V286" {...INK} />
        <rect x="405" y="266" width="26" height="20" rx="4" fill="var(--surface)" {...INK} />
        <path
          d="M411 280 V272 M411 277 H425 V280 M415 277 V274 H422 V277"
          {...THIN}
          stroke="var(--brand)"
        />
        {/* The person, now at the door. */}
        <g className="si-guest">
          <circle cx="494" cy="286" r="6" fill="var(--surface)" {...THIN} />
          <path d="M488 284 Q494 276 500 284 Z" fill="var(--brand)" {...THIN} />
          <path d="M486 312 Q486 294 494 294 Q502 294 502 312 Z" fill="var(--surface)" {...THIN} />
        </g>
        {/* A bed confirmed. */}
        <g className="si-tick">
          <circle cx="480" cy="184" r="14" fill="var(--sheltered)" />
          <path
            d="M473.5 184.5 L478 189 L487 179"
            stroke="#fff"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path d="M398 312 Q420 302 440 312 M520 312 Q540 304 560 312" fill={SNOWCAP} {...THIN} />
      </g>

      {/* The lamp and its light. */}
      <g>
        <path d="M112 152 L84 312 H176 L140 152 Z" fill="url(#si-cone)" className="si-lamp" />
        <path d="M92 312 V150 Q92 136 106 136 H118" {...INK} />
        <path d="M112 136 H142 L148 152 H106 Z" fill="var(--surface)" {...INK} />
        <path d="M84 312 H100" {...INK} />
      </g>

      {/* The person waiting on the kerb, wrapped in a blanket. */}
      <g className="si-person">
        <path d="M110 290 Q128 280 150 290 V312 H110 Z" fill="var(--surface)" {...INK} />
        <path
          d="M108 291 Q128 278 152 291"
          stroke={SNOWCAP}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g className="si-shiver">
          <path d="M114 290 Q112 258 130 256 Q148 258 146 290 Z" fill="var(--surface)" {...INK} />
          <path d="M120 274 Q130 282 140 274" {...THIN} />
          <circle cx="130" cy="246" r="11" fill="var(--surface)" {...INK} />
          <path d="M119 244 Q130 228 141 244 Z" fill="var(--brand)" {...INK} />
          <circle cx="130" cy="231" r="3" fill="var(--brand)" {...THIN} />
          <path d="M125 249 h3 M132 249 h3" {...THIN} />
          <path
            d="M120 257 Q130 263 140 257"
            stroke="var(--brand)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path d="M104 262 q-4 6 0 12 M156 262 q4 6 0 12" {...THIN} opacity="0.5" />
        </g>
        <g fill="var(--surface)" stroke="var(--line-strong)" strokeWidth="1.2">
          <circle className="si-breath" cx="146" cy="244" r="4" />
          <circle
            className="si-breath"
            style={{ animationDelay: "1.6s" }}
            cx="146"
            cy="244"
            r="5.5"
          />
        </g>
      </g>

      {/* The van. */}
      <g className="si-van">
        <path d="M100 322 L150 314 V340 Z" fill="url(#si-beam)" />
        <ellipse cx="52" cy="350" rx="56" ry="4" fill="var(--text)" opacity="0.1" />
        <path d="M4 290 Q4 282 12 282 H70 V342 H4 Z" fill="var(--surface)" {...INK} />
        <path d="M70 296 H88 Q94 296 97 302 L104 320 V342 H70 Z" fill="var(--brand)" {...INK} />
        <path d="M76 302 H87 L94 318 H76 Z" fill="var(--brand-tint)" {...THIN} />
        <rect x="12" y="292" width="20" height="16" rx="3" fill="var(--brand-tint)" {...THIN} />
        <rect x="40" y="292" width="20" height="16" rx="3" fill="var(--brand-tint)" {...THIN} />
        {/* The passenger at the window, once on board. */}
        <g className="si-rider">
          <circle cx="50" cy="303" r="4.5" fill="var(--surface)" {...THIN} />
          <path d="M45.5 301.5 Q50 295 54.5 301.5 Z" fill="var(--brand)" {...THIN} />
        </g>
        <path d="M4 322 H70" stroke="var(--brand)" strokeWidth="3" />
        <path d="M36 314 V342" {...THIN} opacity="0.5" />
        <rect x="99" y="322" width="6" height="7" rx="2" fill="var(--glow)" {...THIN} />
        <path d="M4 282 Q36 276 70 282" stroke={SNOWCAP} strokeWidth="4" strokeLinecap="round" />
        {[26, 82].map((x) => (
          <g key={x}>
            <circle cx={x} cy="344" r="10" fill="var(--text)" />
            <g className="si-wheel">
              <circle cx={x} cy="344" r="4" fill="var(--surface)" />
              <path
                d={`M${x} 337 V351 M${x - 7} 344 H${x + 7}`}
                stroke="var(--surface)"
                strokeWidth="1.4"
                opacity="0.6"
              />
            </g>
          </g>
        ))}
      </g>

      {/* The snow coming down. */}
      <g fill="var(--glow)">
        {SNOW.map(([cx, r, d, t], i) => (
          <circle
            key={i}
            className="si-snow"
            style={{ animationDelay: `${-d}s`, animationDuration: `${t}s` }}
            cx={cx}
            cy={-250}
            r={r}
          />
        ))}
      </g>
    </svg>
  );
}
