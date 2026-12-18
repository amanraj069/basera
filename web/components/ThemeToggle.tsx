"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@phosphor-icons/react";
import { useLang } from "@/lib/lang";

type Theme = "light" | "dark";

// Follows the system until the visitor picks, then remembers the pick.
export function ThemeToggle() {
  const lang = useLang();
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("theme") as Theme | null;
    const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(saved ?? system);
  }, []);
  if (!theme) return <span className="size-9" />;
  const next: Theme = theme === "dark" ? "light" : "dark";
  const Icon = next === "dark" ? Moon : Sun;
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
      className="inline-flex size-9 items-center justify-center rounded-control text-text-2 hover:bg-surface-sunken hover:text-text"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
        setTheme(next);
      }}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
