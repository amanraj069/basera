"use client";

import { useEffect, useState } from "react";
import type { Tag } from "@/lib/api";
import type { Outcome } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { StateIcon } from "@/components/StateGlyph";
import { T } from "@/components/T";
import { PANEL } from "./Scenes";

const TONE = {
  sheltered: "bg-sheltered",
  refused: "bg-refused",
  medical: "bg-escalated bar-hatch",
  escalated: "bg-escalated",
} as const;

// The night's close: everyone found on one bar, then one plain row for each
// outcome. Counts are people. A medical handoff is shown but kept apart.
export function MorningTally({ outcome, tag }: { outcome: Outcome; tag: Tag }) {
  const rows = [
    { state: "sheltered" as const, label: "Sheltered", hi: "आश्रय में", n: outcome.sheltered },
    {
      state: "refused" as const,
      label: "Refused with a blanket",
      hi: "मना किया, कंबल दिया",
      n: outcome.refused,
    },
    { state: "medical" as const, label: "Medical handoff", hi: "मेडिकल मदद", n: outcome.medical },
    { state: "escalated" as const, label: "Escalated", hi: "ऊपर भेजा गया", n: outcome.escalated },
  ];
  const total = rows.reduce((n, r) => n + r.n, 0);
  // The bar grows once from nothing when the card appears.
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <section className={`${PANEL} px-5 pt-4 pb-1`} data-testid="tally-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="type-heading">
          <T en="Night outcome, people" hi="रात का नतीजा, लोग" />
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="num-lg">{outcome.people}</span>
          <span className="type-body-sm text-text-2">
            <T en="people found" hi="लोग मिले" />
          </span>
          <DataTag
            tag={tag}
            align="end"
            source="Counted from tonight's stops when the night closed"
          />
        </p>
      </div>
      <div
        aria-hidden="true"
        className="mt-3 flex h-3 gap-1 overflow-hidden rounded-full bg-surface-sunken shadow-[inset_0_1px_2px_rgba(16,42,68,0.1)]"
      >
        {rows
          .filter((r) => r.n > 0)
          .map((r, i) => (
            <span
              key={r.state}
              className={`h-full rounded-full transition-[width] duration-[600ms] ease-basera motion-reduce:transition-none ${TONE[r.state]}`}
              style={{
                width: grown ? `${(r.n / total) * 100}%` : "0%",
                transitionDelay: `${i * 120}ms`,
              }}
            />
          ))}
      </div>
      <dl className="mt-2">
        {rows.map((r) => (
          <div key={r.state} className="flex items-center gap-3 border-b border-line py-2.5">
            <dt className="type-body-sm flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <span
                aria-hidden="true"
                className={`size-2.5 shrink-0 rounded-[3px] ${TONE[r.state]}`}
              />
              <T en={r.label} hi={r.hi} />
              {r.state === "medical" && (
                <span className="type-caption rounded-tag bg-[color-mix(in_srgb,var(--escalated)_14%,transparent)] px-1.5 py-0.5 text-escalated">
                  <T en="Not counted as sheltered" hi="आश्रय में नहीं गिना" />
                </span>
              )}
            </dt>
            <dd className="type-title tabular-nums" data-testid={`tally-${r.state}`}>
              {r.n}
            </dd>
          </div>
        ))}
      </dl>
      <p className="type-body-sm flex items-center gap-2 py-3 text-text-2">
        <StateIcon state="revisit" />
        <T
          en={`Revisits ${outcome.revisits}, ended in a bed ${outcome.revisitsSheltered}`}
          hi={`दोबारा गए ${outcome.revisits}, बिस्तर तक पहुँचे ${outcome.revisitsSheltered}`}
        />
      </p>
    </section>
  );
}
