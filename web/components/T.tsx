import type { ReactNode } from "react";
import type { Words } from "@/lib/lang";

// Text in both languages. CSS shows only the one the visitor picked, so the
// page never mixes Hindi and English and never flashes the wrong one.
export function T({ en, hi }: { en: ReactNode; hi: ReactNode }) {
  return (
    <>
      <span data-l="en">{en}</span>
      <span data-l="hi" lang="hi">
        {hi}
      </span>
    </>
  );
}

export const W = ({ w }: { w: Words }) => <T en={w.en} hi={w.hi} />;
