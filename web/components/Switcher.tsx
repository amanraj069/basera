"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

// One switcher for the whole site: a sunken track with a raised pill that
// slides to the chosen option. Use it wherever one of a few choices is picked.
export function Switcher<V extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  slide,
  className = "",
}: {
  options: { value: V; label: ReactNode }[];
  value: V;
  onChange: (v: V) => void;
  // What the choice is about, for screen readers.
  label: string;
  size?: "sm" | "md";
  // A fixed name for the sliding pill. Give one when picking an option swaps
  // the part of the page that holds the switcher, so the pill still slides
  // from the old option to the new one.
  slide?: string;
  className?: string;
}) {
  const auto = useId();
  const id = slide ?? auto;
  const still = useReducedMotion();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-panel bg-surface-sunken p-1 ${className}`}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`relative shrink-0 rounded-control whitespace-nowrap transition-colors duration-200 ${
              size === "sm" ? "type-caption h-7 px-2.5" : "type-label h-9 px-3.5"
            } ${on ? "text-text" : "text-text-2 hover:text-text"}`}
          >
            {on && (
              <motion.span
                layoutId={`switcher-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-control bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs)]"
                transition={
                  still
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 36, mass: 0.9 }
                }
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
