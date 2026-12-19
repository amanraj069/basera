// A light layer of snow settled on the top edge of the footer. One static
// SVG, built once on the server: no script, no animation and no filters, so
// it costs nothing on a phone.

// The drawing is wider than any screen and is cropped from the middle, so
// mounds and clumps keep their true shape at every width.
const W = 2400;
// The footer's top line sits at LEDGE. The snow hangs a little past it.
const LEDGE = 40;
const H = 48;

type Pt = [number, number];

// Small seeded random, so the server and every visit draw the same snow.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// A layer of snow is a base depth plus soft mounds where it drifted deeper.
function surface(seed: number, base: number, gap: number, width: number, height: number) {
  const r = rng(seed);
  const mounds: { c: number; w: number; h: number }[] = [];
  for (let c = -gap; c < W + gap; c += gap * (0.6 + r() * 0.8)) {
    mounds.push({ c, w: width * (0.6 + r() * 0.8), h: height * (0.3 + r() * 0.7) });
  }
  return (x: number) =>
    base - mounds.reduce((y, m) => y + m.h * Math.exp(-(((x - m.c) / m.w) ** 2)), 0);
}

// A smooth closed path along the surface, down to the footer line.
function fill(top: (x: number) => number) {
  const pts: Pt[] = [];
  for (let x = 0; x <= W; x += 24) pts.push([x, top(x)]);
  const at = (i: number): Pt => pts[Math.min(pts.length - 1, Math.max(0, i))] ?? [0, 0];
  let d = `M0 ${LEDGE}L0 ${at(0)[1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return `${d}L${W} ${LEDGE}Z`;
}

// A shaded drift behind, and the near layer in front.
const mid = surface(19, 30, 150, 60, 12);
const front = surface(31, 36, 90, 40, 7);

// The lip that hangs just over the footer line, scalloped underneath.
function lip() {
  const r = rng(43);
  let d = `M0 ${LEDGE - 2}L0 ${LEDGE + 1}`;
  for (let x = 0; x < W;) {
    const w = 40 + r() * 90;
    d += `Q${(x + w / 2).toFixed(1)} ${(LEDGE + 2 + r() * 2.5).toFixed(1)} ${(x + w).toFixed(1)} ${LEDGE + 1}`;
    x += w;
  }
  return `${d}L${W} ${LEDGE - 2}Z`;
}

// A few small clumps resting on top, each one or two soft balls with a shadow.
function clumps() {
  const r = rng(59);
  const out: { x: number; y: number; balls: [number, number, number][] }[] = [];
  for (let x = 60; x < W - 60; x += 140 + r() * 220) {
    const size = 2.2 + r() * 2.6;
    const n = 1 + Math.floor(r() * 2);
    const balls: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const bx = x + (i - (n - 1) / 2) * size * 1.2;
      const br = size * (0.75 + r() * 0.35);
      balls.push([bx, front(bx) - br * 0.6, br]);
    }
    out.push({ x, y: front(x), balls });
  }
  return out;
}

// Grains catching the light along the crests.
function grains() {
  const r = rng(71);
  const out: Pt[] = [];
  for (let i = 0; i < 40; i++) {
    const x = r() * W;
    out.push([x, (r() < 0.5 ? mid(x) : front(x)) + 1 + r() * 3]);
  }
  return out;
}

const MID = fill(mid);
const FRONT = fill(front);
const LIP = lip();
const CLUMPS = clumps();
const GRAINS = grains();
const f1 = (n: number) => n.toFixed(1);

export function SnowDrift() {
  return (
    <div
      aria-hidden="true"
      className="snow-drift pointer-events-none absolute inset-x-0 bottom-full z-10 h-[clamp(24px,3.2vw,48px)] translate-y-[16.7%] select-none"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
      >
        <defs>
          <linearGradient id="drift-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="dg-mid-top" />
            <stop offset="1" className="dg-mid-low" />
          </linearGradient>
          <linearGradient id="drift-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="dg-front-top" />
            <stop offset="0.7" className="dg-front-mid" />
            <stop offset="1" className="dg-front-low" />
          </linearGradient>
          <linearGradient id="drift-cast" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="dg-cast" />
            <stop offset="1" className="dg-cast" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="drift-ball" cx="0.38" cy="0.32" r="0.75">
            <stop offset="0" className="dg-ball-light" />
            <stop offset="0.6" className="dg-front-top" />
            <stop offset="1" className="dg-ball-edge" />
          </radialGradient>
        </defs>
        {/* Shadow cast on the footer just under the overhang. */}
        <rect x="0" y={LEDGE} width={W} height="6" fill="url(#drift-cast)" />
        <path d={MID} fill="url(#drift-mid)" className="drift-rim" />
        {/* A soft shade where the near layer meets the one behind it. */}
        <path d={FRONT} className="drift-ao" strokeWidth="5" />
        <path d={FRONT} fill="url(#drift-front)" className="drift-rim" />
        <path d={LIP} className="drift-lip" />
        {CLUMPS.map((c, i) => (
          <g key={i}>
            <ellipse
              cx={f1(c.x + 1)}
              cy={f1(c.y + 0.4)}
              rx={f1(c.balls.length * 3 + 2.5)}
              ry="1.3"
              className="drift-shade"
            />
            {c.balls.map(([x, y, br], j) => (
              <circle key={j} cx={f1(x)} cy={f1(y)} r={f1(br)} fill="url(#drift-ball)" />
            ))}
          </g>
        ))}
        {GRAINS.map(([x, y], i) => (
          <circle key={i} cx={f1(x)} cy={f1(y)} r="0.8" className="drift-grain" />
        ))}
      </svg>
    </div>
  );
}
