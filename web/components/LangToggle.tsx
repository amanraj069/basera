"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { setLang, useLang, type Lang } from "@/lib/lang";

const OPTIONS: { id: Lang; label: string; short: string; name: string }[] = [
  { id: "en", label: "English", short: "EN", name: "English" },
  { id: "hi", label: "हिंदी", short: "हिं", name: "हिंदी" },
];

// English or Hindi for the whole site. Each label is written in its own language.
export function LangToggle({ onInk = false }: { onInk?: boolean }) {
  const lang = useLang();
  const id = useId();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`type-body-sm inline-flex rounded-[10px] border p-0.5 ${onInk ? "border-frame-line bg-ink-raised" : "border-line bg-surface-sunken"}`}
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
            className={`relative min-h-8 rounded-[8px] px-2.5 font-[500] transition-colors duration-200 ease-basera ${
              on
                ? "text-text"
                : onInk
                  ? "text-on-ink-2 hover:text-on-ink"
                  : "text-text-2 hover:text-text"
            }`}
          >
            {on && (
              <motion.span
                layoutId={`lang-thumb-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-[8px] bg-surface shadow-[0_1px_2px_rgba(11,31,46,0.1)]"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative max-[480px]:hidden">{o.label}</span>
            <span className="relative min-[481px]:hidden">{o.short}</span>
          </button>
        );
      })}
    </div>
  );
}
