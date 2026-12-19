"use client";

import { useEffect, useId, useState } from "react";
import { useLang } from "@/lib/lang";

// The sun and moon icon is the Classic toggle from Theme Toggles
// (toggles.dev, github.com/AlfieJones/theme-toggles), MIT licence.
// Its styles live in globals.css under "theme-toggle".

type Theme = "light" | "dark";

// Follows the system until the visitor picks, then remembers the pick.
export function ThemeToggle() {
  const lang = useLang();
  const id = useId().replace(/:/g, "");
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    let saved: Theme | null = null;
    try {
      saved = localStorage.getItem("theme") as Theme | null;
    } catch {
      // Storage can be blocked. Follow the system.
    }
    const system = matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(saved ?? system);
  }, []);
  const dark = theme === "dark";
  const next: Theme = dark ? "light" : "dark";
  const label =
    lang === "hi"
      ? next === "dark"
        ? "गहरा रंग"
        : "हल्का रंग"
      : next === "dark"
        ? "Dark theme"
        : "Light theme";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={!theme}
      className={`theme-toggle inline-flex size-9 items-center justify-center rounded-control text-[22px] text-text transition-transform duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
        dark ? "theme-toggle--toggled" : ""
      }`}
      style={{ "--theme-toggle__classic--duration": "750ms" } as React.CSSProperties}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("theme", next);
        } catch {
          // The theme still changes for this visit.
        }
        setTheme(next);
      }}
    >
      <svg
        aria-hidden="true"
        width="1em"
        height="1em"
        fill="currentColor"
        strokeLinecap="round"
        className="theme-toggle__classic"
        viewBox="0 0 32 32"
      >
        <clipPath id={`${id}-cutout`}>
          <path d="M0-5h30a1 1 0 0 0 9 13v24H0Z" />
        </clipPath>
        <g clipPath={`url(#${id}-cutout)`}>
          <circle cx="16" cy="16" r="9.34" />
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M16 5.5v-4" />
            <path d="M16 30.5v-4" />
            <path d="M1.5 16h4" />
            <path d="M26.5 16h4" />
            <path d="m23.4 8.6 2.8-2.8" />
            <path d="m5.7 26.3 2.9-2.9" />
            <path d="m5.8 5.8 2.8 2.8" />
            <path d="m23.4 23.4 2.9 2.9" />
          </g>
        </g>
      </svg>
    </button>
  );
}
