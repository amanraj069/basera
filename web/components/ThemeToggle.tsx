"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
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
      className="inline-flex size-9 items-center justify-center overflow-hidden rounded-control text-text-2 transition-[background-color,color,transform] duration-150 hover:bg-surface-sunken hover:text-text active:scale-90"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
        setTheme(next);
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={next}
          initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex"
        >
          <Icon size={20} aria-hidden="true" />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
