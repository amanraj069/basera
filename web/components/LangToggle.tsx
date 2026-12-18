"use client";

import { setLang, useLang, type Lang } from "@/lib/lang";

const OPTIONS: { id: Lang; label: string; short: string; name: string }[] = [
  { id: "en", label: "English", short: "EN", name: "English" },
  { id: "hi", label: "हिंदी", short: "हिं", name: "हिंदी" },
];

// English or Hindi for the whole site. Each label is written in its own language.
export function LangToggle({ onInk = false }: { onInk?: boolean }) {
  const lang = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`type-body-sm inline-flex rounded-control p-0.5 ${onInk ? "bg-ink-raised" : "bg-surface-sunken"}`}
      data-testid="lang-toggle"
    >
      {OPTIONS.map((o) => {
        const on = lang === o.id;
        return (
          <button
            key={o.id}
            type="button"
            lang={o.id}
            aria-pressed={on}
            aria-label={o.name}
            onClick={() => setLang(o.id)}
            className={`min-h-8 rounded-[8px] px-2.5 font-[500] transition-colors duration-[120ms] ease-basera ${
              on
                ? "bg-surface text-text shadow-[0_1px_2px_rgba(11,31,46,0.08)]"
                : onInk
                  ? "text-on-ink-2 hover:text-on-ink"
                  : "text-text-2 hover:text-text"
            }`}
          >
            <span className="max-[480px]:hidden">{o.label}</span>
            <span className="min-[481px]:hidden">{o.short}</span>
          </button>
        );
      })}
    </div>
  );
}
