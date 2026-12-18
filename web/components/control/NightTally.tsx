import type { Tag } from "@/lib/api";
import type { Outcome } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { StateGlyph } from "@/components/StateGlyph";
import { T } from "@/components/T";

// The night's close for the control room panel: the same four numbers as the
// morning tally, without a frame of its own. Counts are people.
export function NightTally({ outcome, tag }: { outcome: Outcome; tag: Tag }) {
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
  return (
    <section className="flex flex-col gap-3" data-testid="tally-card">
      <div className="flex items-center justify-between">
        <h3 className="type-heading">
          <T en="Night outcome, people" hi="रात का नतीजा, लोग" />
        </h3>
        <DataTag
          tag={tag}
          align="end"
          source="Counted from tonight's stops when the night closed"
        />
      </div>
      <dl className="grid grid-cols-2 overflow-hidden rounded-tile border border-line bg-surface-sunken">
        {rows.map((r, i) => (
          <div
            key={r.label}
            className={`flex flex-col gap-0.5 px-3 py-2.5 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line" : ""}`}
          >
            <dt className="type-caption flex items-center gap-2 text-text-2">
              <StateGlyph state={r.state} />
              <T en={r.label} hi={r.hi} />
            </dt>
            <dd className="type-title tabular-nums" data-testid={`tally-${r.state}`}>
              {r.n}
            </dd>
          </div>
        ))}
      </dl>
      <p className="type-mono text-text-2">
        <T
          en={`Revisits ${outcome.revisits}, ended in a bed ${outcome.revisitsSheltered}`}
          hi={`दोबारा गए ${outcome.revisits}, बिस्तर तक पहुँचे ${outcome.revisitsSheltered}`}
        />
      </p>
    </section>
  );
}
