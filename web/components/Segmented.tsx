"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface Segment<K extends string> {
  id: K;
  label: ReactNode;
}

// One segmented control for tabs and filters. The thumb slides, the labels
// keep the width of their longer language.
export function Segmented<K extends string>({
  items,
  value,
  onChange,
  label,
  tabs = false,
  size = "md",
  className = "",
}: {
  items: Segment<K>[];
  value: K;
  onChange: (k: K) => void;
  label: string;
  tabs?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const id = useId();
  const still = useReducedMotion();
  return (
    <div
      role={tabs ? "tablist" : "group"}
      aria-label={label}
      className={`inline-flex rounded-tile border border-line bg-surface-sunken p-1 ${className}`}
    >
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role={tabs ? "tab" : undefined}
            id={tabs ? `${id}-tab-${it.id}` : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            onClick={() => onChange(it.id)}
            className={`relative flex-1 rounded-control font-[500] whitespace-nowrap transition-colors duration-150 ${
              size === "sm" ? "type-label h-7 px-3" : "type-body-sm h-8 px-4"
            } ${on ? "text-text" : "text-text-2 hover:text-text"}`}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-control border border-line bg-surface shadow-xs"
                transition={
                  still ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }
                }
              />
            )}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
