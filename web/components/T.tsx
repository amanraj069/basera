import type { ReactNode } from "react";
import type { Words } from "@/lib/lang";

// Text in both languages. CSS shows only the one the visitor picked, so the
// page never mixes Hindi and English and never flashes the wrong one.
// With fixed, both are laid over each other and the other one is only made
// invisible, so the text keeps the room of the longer one and nothing around
// it moves when the language changes.
export function T({ en, hi, fixed = false }: { en: ReactNode; hi: ReactNode; fixed?: boolean }) {
  const both = (
    <>
      <span data-l="en">{en}</span>
      <span data-l="hi" lang="hi">
        {hi}
      </span>
    </>
  );
  return fixed ? <span className="t-fixed">{both}</span> : both;
}

export const W = ({ w }: { w: Words }) => <T en={w.en} hi={w.hi} />;
