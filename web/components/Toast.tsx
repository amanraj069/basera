"use client";

import { useEffect, type ReactNode } from "react";
import type { Display } from "@/lib/night";
import { StateGlyph } from "./StateGlyph";

// Bottom left, 4 seconds, glyph plus one sentence.
export function Toast({
  message,
  state,
  onDone,
}: {
  message: ReactNode | null;
  state: Display;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDone, 4000);
    return () => clearTimeout(id);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      role="status"
      className="type-body-sm fixed bottom-4 left-4 z-50 flex w-[360px] max-w-[calc(100vw-32px)] items-center gap-2 rounded-control border border-line bg-surface p-3 shadow-float dark:border-line-strong dark:shadow-none"
    >
      <StateGlyph state={state} />
      <span>{message}</span>
    </div>
  );
}
