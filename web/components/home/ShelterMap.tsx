import { LABELS, OUTLINE, POINTS, RIVER } from "@/lib/shelter-map";

const halo = {
  paintOrder: "stroke",
  stroke: "var(--surface)",
  strokeWidth: 4,
  strokeLinejoin: "round",
} as const;

// Every night shelter in Delhi as a dot sized by its beds.
export function ShelterMap() {
  return (
    <svg
      viewBox="0 0 560 596"
      className="block h-auto w-full overflow-visible"
      role="img"
      aria-label="Map of Delhi with all 382 night shelters as dots sized by beds"
    >
      <path d={OUTLINE} fill="var(--surface)" stroke="var(--line-strong)" strokeWidth={1.2} />
      <path d={RIVER} fill="none" stroke="var(--brand)" strokeOpacity={0.35} strokeWidth={2} />
      <g fill="var(--brand)" fillOpacity={0.62} stroke="var(--surface)" strokeWidth={0.75}>
        {POINTS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <g className="font-sans" fontSize={13} fontWeight={500}>
        <text x={422} y={109} fill="var(--text-2)" fontSize={15} style={halo} data-l="hi">
          यमुना
        </text>
        <text x={422} y={109} fill="var(--text-2)" fontSize={14} style={halo} data-l="en">
          Yamuna
        </text>
        {LABELS.map((l) => (
          <g key={l.en} className={l.wideOnly ? "max-sm:hidden" : undefined}>
            {l.leader && (
              <line
                x1={l.leader[0]}
                y1={l.leader[1]}
                x2={l.leader[2]}
                y2={l.leader[3]}
                stroke="var(--text)"
                strokeOpacity={0.55}
                strokeWidth={1}
              />
            )}
            <text x={l.x} y={l.y} textAnchor={l.anchor} fill="var(--text)" style={halo} data-l="en">
              {l.en}
            </text>
            <text x={l.x} y={l.y} textAnchor={l.anchor} fill="var(--text)" style={halo} data-l="hi">
              {l.hi}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
