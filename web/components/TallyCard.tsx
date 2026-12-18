import type { Tag } from "@/lib/api";
import type { Outcome } from "@/lib/night";
import { DataTag } from "./DataTag";
import { StateGlyph } from "./StateGlyph";
import { T } from "./T";

// The night's close: four numbers, then revisits. Counts are people.
export function TallyCard({ outcome, tag }: { outcome: Outcome; tag: Tag }) {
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
    <section className="flex flex-col gap-4 rounded-panel bg-panel p-5" data-testid="tally-card">
      <div className="flex items-center justify-between">
        <h2 className="type-heading">
          <T en="Night outcome, people" hi="रात का नतीजा, लोग" />
        </h2>
        <DataTag
          tag={tag}
          align="end"
          source="Counted from tonight's stops when the night closed"
        />
      </div>
      <dl className="grid grid-cols-2 gap-4">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col">
            <dt className="type-body-sm flex items-center gap-2 text-text-2">
              <StateGlyph state={r.state} />
              <T en={r.label} hi={r.hi} />
            </dt>
            <dd className="num-lg" data-testid={`tally-${r.state}`}>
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
