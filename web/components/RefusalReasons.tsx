"use client";

import { REASONS } from "@/lib/night";
import { useLang } from "@/lib/lang";
import { Sheet } from "./Sheet";
import { T } from "./T";

// Five rows, one tap each. No free text.
export function RefusalReasons({
  open,
  onClose,
  onPick,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (reason: (typeof REASONS)[number]["id"]) => void;
  busy: boolean;
}) {
  const lang = useLang();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={lang === "hi" ? "मना क्यों किया" : "Why did they refuse"}
    >
      <h2 className="type-heading">
        <T en="Why did they refuse?" hi="मना क्यों किया?" />
      </h2>
      <ul className="flex flex-col" data-testid="refusal-reasons">
        {REASONS.map((r) => (
          <li key={r.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => onPick(r.id)}
              className="type-heading flex min-h-[72px] w-full items-center rounded-control px-2 text-left hover:bg-surface-sunken disabled:opacity-60"
            >
              <T en={r.en} hi={r.hi} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClose}
        className="type-body-sm min-h-11 self-start rounded-control text-text-2 underline underline-offset-4"
      >
        <T en="Back" hi="वापस" />
      </button>
    </Sheet>
  );
}
