"use client";

import { useState } from "react";
import { Minus, Plus } from "@phosphor-icons/react";
import { DataTag } from "./DataTag";
import { BigPrimary } from "./DecisionButtons";
import type { Tag } from "@/lib/api";
import { useLang } from "@/lib/lang";
import { T } from "./T";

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
    <section className="flex flex-col gap-6" data-testid="free-beds-entry">
      <h2 className="type-title">
        <T en="Tonight's free beds" hi="आज रात के खाली बिस्तर" />
      </h2>
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={lang === "hi" ? "एक बिस्तर कम" : "One bed fewer"}
          onClick={() => step(-1)}
          disabled={n <= 0}
          className="flex size-[72px] items-center justify-center rounded-control border border-line-strong bg-surface shadow-xs hover:bg-panel disabled:opacity-60"
        >
          <Minus size={20} aria-hidden="true" />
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
          className="num-lg w-28 rounded-control border border-line-strong bg-surface py-3 text-center text-text"
        />
        <button
          type="button"
          aria-label={lang === "hi" ? "एक बिस्तर और" : "One bed more"}
          onClick={() => step(1)}
          disabled={n >= max}
          className="flex size-[72px] items-center justify-center rounded-control border border-line-strong bg-surface shadow-xs hover:bg-panel disabled:opacity-60"
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="type-body-sm flex flex-wrap items-center gap-2 text-text-2">
        <T en="Starts at the estimate of" hi="अनुमान से शुरू:" />{" "}
        <span className="font-mono">{start}</span>
        <DataTag
          tag={startTag}
          source="Capacity minus the last night reported on the Delhi shelter board public occupancy page"
        />
        {capacity !== null && (
          <span className="flex items-center gap-2">
            <T en="Capacity" hi="क्षमता" /> <span className="font-mono">{capacity}</span>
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
      />
    </section>
  );
}
