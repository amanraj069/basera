"use client";

import { REASONS } from "@/lib/night";
import { Sheet } from "./Sheet";

// Five rows, one tap each. Hindi first. No free text.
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
  return (
    <Sheet open={open} onClose={onClose} label="Why did they refuse">
      <h2 className="flex flex-col">
        <span lang="hi" className="type-heading">
          मना क्यों किया?
        </span>
        <span className="type-body-sm text-text-2">Why did they refuse?</span>
      </h2>
      <ul className="flex flex-col" data-testid="refusal-reasons">
        {REASONS.map((r) => (
          <li key={r.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => onPick(r.id)}
              className="flex min-h-[72px] w-full flex-col items-start justify-center rounded-control px-2 text-left hover:bg-surface-sunken disabled:opacity-60"
            >
              <span lang="hi" className="type-heading">
                {r.hi}
              </span>
              <span className="type-body-sm text-text-2">{r.en}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClose}
        className="type-body-sm min-h-11 self-start rounded-control text-text-2 underline underline-offset-4"
      >
        Back
      </button>
    </Sheet>
  );
}
