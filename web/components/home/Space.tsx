// The night sky: fine stars and a cold horizon. Deterministic, so the server
// and the browser draw the same sky.

const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

// Sparse stars filling the nearest positioned parent. Every fifth one twinkles.
export function StarField({
  count = 80,
  maxTop = 85,
  seed = 0,
}: {
  count?: number;
  maxTop?: number;
  seed?: number;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: count }, (_, i) => {
        const k = i + seed * 1000;
        const twinkle = i % 5 === 0;
        const size = hash(k, 3) < 0.85 ? 1 : 2;
        return (
          <span
            key={i}
            className={`absolute rounded-full bg-[#e6f1f8] ${twinkle ? "animate-pulse motion-reduce:animate-none" : ""}`}
            style={{
              left: `${(hash(k, 1) * 100).toFixed(2)}%`,
              top: `${(hash(k, 2) * maxTop).toFixed(2)}%`,
              width: size,
              height: size,
              opacity: Number((0.25 + hash(k, 4) * 0.55).toFixed(2)),
              animationDuration: twinkle ? "4s" : undefined,
              animationDelay: twinkle ? `${(hash(k, 5) * 4).toFixed(2)}s` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

// Cold light rising behind a dark horizon, the rim brightest at the top.
export function Horizon() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute top-0 left-1/2 h-32 w-[70%] -translate-x-1/2 rounded-[50%] bg-[#5fa3d1]/25 blur-[60px]" />
      <div className="absolute top-12 left-1/2 aspect-square w-[220%] -translate-x-1/2 rounded-full bg-frame" />
      <div className="absolute top-12 left-1/2 aspect-square w-[220%] -translate-x-1/2 rounded-full shadow-[inset_0_1px_0_0_rgba(191,224,245,0.75),inset_0_18px_40px_-22px_rgba(120,180,222,0.4)] [mask-image:linear-gradient(to_right,transparent_20%,black_42%,black_58%,transparent_80%)]" />
    </div>
  );
}
