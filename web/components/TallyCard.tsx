import type { Tag } from "@/lib/api";
import type { Outcome } from "@/lib/night";
import { DataTag } from "./DataTag";
import { StateGlyph } from "./StateGlyph";

// The night's close: four numbers, then revisits. Counts are people.
export function TallyCard({ outcome, tag }: { outcome: Outcome; tag: Tag }) {
  const rows = [
    { state: "sheltered" as const, label: "Sheltered", n: outcome.sheltered },
    { state: "refused" as const, label: "Refused with a blanket", n: outcome.refused },
    { state: "medical" as const, label: "Medical handoff", n: outcome.medical },
    { state: "escalated" as const, label: "Escalated", n: outcome.escalated },
  ];
  return (
    <section
      className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4"
      data-testid="tally-card"
    >
      <div className="flex items-center justify-between">
        <h2 className="type-heading">Night outcome, people</h2>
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
              {r.label}
            </dt>
            <dd className="num-lg" data-testid={`tally-${r.state}`}>
              {r.n}
            </dd>
          </div>
        ))}
      </dl>
      <p className="type-mono text-text-2">
        Revisits {outcome.revisits}, ended in a bed {outcome.revisitsSheltered}
      </p>
    </section>
  );
}
