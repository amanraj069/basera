"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { setLang, useLang, type Lang } from "@/lib/lang";

const OPTIONS: { id: Lang; label: string; short: string; name: string }[] = [
  { id: "en", label: "English", short: "EN", name: "English" },
  { id: "hi", label: "हिंदी", short: "हिं", name: "हिंदी" },
];

// English or Hindi for the whole site. Each label is written in its own language.
// Full spells out both names, from a tablet up. A phone keeps the short ones.
export function LangToggle({ onInk = false, full = false }: { onInk?: boolean; full?: boolean }) {
  const lang = useLang();
  const id = useId();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`type-label inline-grid h-8 grid-cols-2 rounded-control p-0.5 ${full ? "w-[76px] sm:w-[148px]" : "w-[76px]"} ${onInk ? "bg-on-frame/[0.06]" : "bg-surface-sunken"}`}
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
            {full ? (
              <>
                <span className="relative sm:hidden">{o.short}</span>
                <span className="relative max-sm:hidden">{o.label}</span>
              </>
            ) : (
              <span className="relative">{o.short}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
