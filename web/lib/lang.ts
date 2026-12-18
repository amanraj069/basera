"use client";

import { useSyncExternalStore } from "react";

// The visitor's language. English until they pick Hindi, then remembered.
// The pick lives on <html data-lang>, set before paint by the layout script.

export type Lang = "en" | "hi";
export interface Words {
  en: string;
  hi: string;
}

const KEY = "lang";
const EVENT = "basera-lang";

const read = (): Lang => (document.documentElement.dataset.lang === "hi" ? "hi" : "en");

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

// For text that cannot be a <T>, such as aria labels and placeholders.
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "en");
}

export function setLang(lang: Lang) {
  const root = document.documentElement;
  root.dataset.lang = lang;
  root.lang = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Private mode: the pick lasts for this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}
