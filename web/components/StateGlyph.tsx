import { wordsOf, type Display } from "@/lib/night";
import { W } from "./T";

const COLOUR: Record<Display, string> = {
  sheltered: "var(--sheltered)",
  waiting: "var(--waiting)",
  escalated: "var(--escalated)",
  refused: "var(--refused)",
  medical: "var(--escalated)",
  revisit: "var(--waiting)",
  not_started: "var(--text-3)",
};

// 8px glyphs from DESIGN.md section 6. Colour is never the only signal.
export function StateGlyph({ state, size = 8 }: { state: Display; size?: number }) {
  const c = COLOUR[state];
  const common = { width: size, height: size, viewBox: "0 0 8 8", "aria-hidden": true as const };
  switch (state) {
    case "sheltered":
      return (
        <svg {...common}>
          <rect width="8" height="8" fill={c} />
        </svg>
      );
    case "waiting":
    case "revisit":
      return (
        <svg {...common}>
          <rect x="0.5" y="0.5" width="7" height="7" fill="none" stroke={c} />
          <rect width="8" height="4" fill={c} />
        </svg>
      );
    case "escalated":
      return (
        <svg {...common}>
          <path d="M4 0 8 8H0z" fill={c} />
        </svg>
      );
    case "refused":
      return (
        <svg {...common}>
          <rect x="0.5" y="0.5" width="7" height="7" fill="none" stroke={c} />
        </svg>
      );
    case "medical":
      return (
        <svg {...common}>
          <path d="M4 0 8 4 4 8 0 4z" fill={c} />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="0.5" y="0.5" width="7" height="7" fill="none" stroke={c} strokeDasharray="1 1" />
        </svg>
      );
  }
}

// Glyph plus word, in body-sm 500. No badge background.
export function StateLabel({ state, extra }: { state: Display; extra?: string }) {
  return (
    <span className="type-body-sm inline-flex items-center gap-2 font-[500]" data-state={state}>
      <StateGlyph state={state} />
      <span>
        <W w={wordsOf(state)} />
      </span>
      {extra && <span className="font-mono font-[400] text-text-2">{extra}</span>}
    </span>
  );
}
