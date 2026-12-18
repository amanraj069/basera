"use client";

import { useState } from "react";
import { Icon } from "./icons/Icon";
import { DataTag } from "./DataTag";
import { BigPrimary } from "./DecisionButtons";
import type { Tag } from "@/lib/api";
import { useLang } from "@/lib/lang";
import { T } from "./T";
import { FillBar, PANEL, SnowPoint } from "./field/Screen";

const stepper =
  "grid size-20 max-sm:size-14 shrink-0 place-items-center rounded-control bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-[transform,background-color] duration-150 hover:bg-panel active:scale-[0.96] disabled:opacity-60";

// Caretaker at 22:00: tonight's free beds, starting from the estimate.
export function FreeBedsEntry({
  start,
  startTag,
  capacity,
  busy,
  onSave,
}: {
  start: number;
  startTag: Tag;
  capacity: number | null;
  busy: boolean;
  onSave: (n: number) => void;
}) {
  const lang = useLang();
  const [n, setN] = useState(start);
  const max = capacity ?? 2000;
  const step = (d: number) => setN((v) => Math.min(max, Math.max(0, v + d)));
  return (
    <section
      className={`${PANEL} grid w-full flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1fr)_380px]`}
      data-testid="free-beds-entry"
    >
      <div className="flex min-w-0 flex-col justify-center gap-6 p-10 max-lg:p-6 max-sm:gap-4 max-sm:p-4">
        <h2 className="type-h2 font-[300] tracking-[-0.03em] text-balance max-sm:text-[26px]">
          <T en="How many beds are free tonight?" hi="आज रात कितने बिस्तर खाली हैं?" />
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={lang === "hi" ? "एक बिस्तर कम" : "One bed fewer"}
            onClick={() => step(-1)}
            disabled={n <= 0}
            className={stepper}
          >
            <Icon name="minus" size={20} />
          </button>
          <label className="sr-only" htmlFor="free-beds">
            <T en="Tonight's free beds" hi="आज रात के खाली बिस्तर" />
          </label>
          <input
            id="free-beds"
            inputMode="numeric"
            value={n}
            onChange={(e) => {
              const v = Number(e.target.value.replace(/\D/g, ""));
              if (Number.isFinite(v)) setN(Math.min(max, v));
            }}
            className="num-hero h-20 w-36 min-w-0 rounded-control max-sm:h-14 max-sm:flex-1 max-sm:text-[36px] bg-surface-sunken text-center text-text shadow-[inset_0_1px_2px_rgba(16,42,68,0.08),0_0_0_1px_var(--line-strong)]"
          />
          <button
            type="button"
            aria-label={lang === "hi" ? "एक बिस्तर और" : "One bed more"}
            onClick={() => step(1)}
            disabled={n >= max}
            className={stepper}
          >
            <Icon name="plus" size={20} />
          </button>
        </div>
        {capacity !== null && <FillBar value={n} of={capacity} />}
        <p className="type-body-sm flex flex-wrap items-center gap-x-2 gap-y-1 text-text-2">
          <T en="Starts at the estimate of" hi="अनुमान से शुरू:" />{" "}
          <span className="text-text tabular-nums">{start}</span>
          <DataTag
            tag={startTag}
            source="Capacity minus the last night reported on the Delhi shelter board public occupancy page"
          />
          {capacity !== null && (
            <span className="flex items-center gap-2">
              <T en="Capacity" hi="क्षमता" />{" "}
              <span className="text-text tabular-nums">{capacity}</span>
              <DataTag
                tag="REAL"
                align="end"
                source="Sanctioned capacity on the Delhi shelter board public pages"
              />
            </span>
          )}
        </p>
        <BigPrimary
          hi="खाली बिस्तर सेव करें"
          en="Save free beds"
          onClick={() => onSave(n)}
          disabled={busy}
          wait={busy}
          className="lg:max-w-[320px]"
        />
      </div>
      {/* What the number does once it is saved. */}
      <ul className="flex min-w-0 flex-col justify-center gap-5 max-sm:gap-3 border-l border-line bg-panel p-8 max-lg:border-t max-lg:border-l-0 max-lg:p-6 max-sm:p-4">
        <SnowPoint>
          <T en="It starts at the estimate" hi="शुरुआत अनुमान से होती है" />
        </SnowPoint>
        <SnowPoint>
          <T
            en="Your number replaces the estimate for tonight"
            hi="आपकी संख्या आज रात के लिए अनुमान की जगह लेती है"
          />
        </SnowPoint>
        <SnowPoint>
          <T en="Each bed you give takes one off" hi="हर दिए गए बिस्तर पर एक कम होता है" />
        </SnowPoint>
      </ul>
    </section>
  );
}
