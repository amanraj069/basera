import type { ReactNode } from "react";
import type { Words } from "@/lib/lang";

// Text in both languages. CSS shows only the one the visitor picked, so the
// page never mixes Hindi and English and never flashes the wrong one.
// With fixed, both are laid over each other and the other one is only made
// invisible, so the text keeps the room of the longer one and nothing around
// it moves when the language changes. The shown one is centred in that room,
// or kept at the start with start, for text in a left aligned list.
export function T({
  en,
  hi,
  fixed = false,
  start = false,
}: {
  en: ReactNode;
  hi: ReactNode;
  fixed?: boolean;
  start?: boolean;
}) {
  const both = (
    <>
      <span data-l="en">{en}</span>
      <span data-l="hi" lang="hi">
        {hi}
      </span>
    </>
  );
  return fixed ? <span className={start ? "t-fixed t-start" : "t-fixed"}>{both}</span> : both;
}

export const W = ({ w }: { w: Words }) => <T en={w.en} hi={w.hi} />;
