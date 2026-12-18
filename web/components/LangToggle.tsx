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
      className={`type-label inline-grid h-8 w-[120px] grid-cols-2 rounded-control border p-0.5 max-[480px]:w-[84px] ${onInk ? "border-frame-line bg-white/[0.04]" : "border-line bg-surface-sunken"}`}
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
            className={`relative rounded-[6px] font-[500] transition-colors duration-150 ease-basera ${
              on
                ? "text-text"
                : onInk
                  ? "text-on-frame-2 hover:text-on-frame"
                  : "text-text-2 hover:text-text"
            }`}
          >
            {on && (
              <motion.span
                layoutId={`lang-thumb-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-[6px] bg-surface shadow-xs"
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
