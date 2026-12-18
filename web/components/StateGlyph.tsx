import { wordsOf, type Display } from "@/lib/night";
import { W } from "./T";
import { Icon, type IconName } from "./icons/Icon";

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
          <rect width="8" height="8" rx="1.25" fill={c} />
        </svg>
      );
    case "waiting":
    case "revisit":
      return (
        <svg {...common}>
          <rect x="0.5" y="0.5" width="7" height="7" rx="1.25" fill="none" stroke={c} />
          <path d="M1.25 0h5.5A1.25 1.25 0 0 1 8 1.25V4H0V1.25A1.25 1.25 0 0 1 1.25 0Z" fill={c} />
        </svg>
      );
    case "escalated":
      return (
        <svg {...common}>
          <path d="M4 0.5 7.5 7.5H0.5z" fill={c} stroke={c} strokeLinejoin="round" />
        </svg>
      );
    case "refused":
      return (
        <svg {...common}>
          <rect x="0.5" y="0.5" width="7" height="7" rx="1.25" fill="none" stroke={c} />
        </svg>
      );
    case "medical":
      return (
        <svg {...common}>
          <path d="M4 0.5 7.5 4 4 7.5 0.5 4z" fill={c} stroke={c} strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect
            x="0.5"
            y="0.5"
            width="7"
            height="7"
            fill="none"
            stroke={c}
            rx="1.25"
            strokeDasharray="1 1"
          />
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

const ICON: Record<Display, IconName> = {
  sheltered: "sheltered",
  waiting: "waiting",
  escalated: "escalate",
  refused: "said-no",
  medical: "medical",
  revisit: "revisit",
  not_started: "not-started",
};

// The same state as a full icon from the set. Only its solid takes the colour.
export function StateIcon({ state, size = 16 }: { state: Display; size?: 16 | 20 | 24 }) {
  return (
    <span
      className="inline-flex text-text-2"
      style={{ ["--icon-solid" as string]: COLOUR[state] }}
      data-state-icon={state}
    >
      <Icon name={ICON[state]} size={size} />
    </span>
  );
}
