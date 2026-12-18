"use client";

import { useState } from "react";
import { REASONS } from "@/lib/night";
import { useLang } from "@/lib/lang";
import { Spinner } from "./Buttons";
import { Icon } from "./icons/Icon";
import { Sheet } from "./Sheet";
import { T } from "./T";
import { PANEL } from "./field/Screen";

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
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={lang === "hi" ? "मना क्यों किया" : "Why did they refuse"}
    >
      <h2 className="type-heading">
        <T en="Why did they refuse?" hi="मना क्यों किया?" />
      </h2>
      <ul className="flex flex-col gap-2" data-testid="refusal-reasons">
        {REASONS.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setPicked(r.id);
                onPick(r.id);
              }}
              className={`${PANEL} type-heading flex min-h-[64px] w-full items-center gap-3 px-4 text-left transition-[transform,background-color] duration-150 hover:bg-panel active:scale-[0.98] disabled:opacity-60`}
            >
              <T en={r.en} hi={r.hi} />
              <span className="ml-auto shrink-0 text-text-3">
                {busy && picked === r.id ? <Spinner /> : <Icon name="chevron-right" size={16} />}
              </span>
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
