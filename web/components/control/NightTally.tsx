import type { Tag } from "@/lib/api";
import type { Outcome } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { StateGlyph } from "@/components/StateGlyph";
import { T } from "@/components/T";

const ROWS = [
  {
    state: "sheltered",
    label: "Sheltered",
    hi: "आश्रय में",
    tint: "bg-sheltered-tint",
    bar: "bg-sheltered",
  },
  {
    state: "refused",
    label: "Refused with a blanket",
    hi: "मना किया, कंबल दिया",
    tint: "bg-refused-tint",
    bar: "bg-refused",
  },
  {
    state: "medical",
    label: "Medical handoff",
    hi: "मेडिकल मदद",
    tint: "bg-escalated-tint",
    bar: "bg-escalated bar-hatch",
  },
  {
    state: "escalated",
    label: "Escalated",
    hi: "ऊपर भेजा गया",
    tint: "bg-escalated-tint",
    bar: "bg-escalated",
  },
] as const;

// The night's close for the control room panel: the same four numbers as the
// morning tally. Counts are people. The bar shows each share of the night.
export function NightTally({ outcome, tag }: { outcome: Outcome; tag: Tag }) {
  const total = ROWS.reduce((n, r) => n + outcome[r.state], 0);
  return (
    <section
      className="flex shrink-0 flex-col overflow-hidden rounded-tile border border-line bg-surface"
      data-testid="tally-card"
    >
      <div className="flex flex-col gap-3 bg-surface-sunken px-4 pt-3.5 pb-4">
        <div className="flex items-end justify-between gap-3">
          <h3 className="type-label text-text-2">
            <T en="Night outcome" hi="रात का नतीजा" />
            <DataTag
              tag={tag}
              align="end"
              source="Counted from tonight's stops when the night closed"
            />
          </h3>
          <p className="flex items-baseline gap-1.5">
            <span className="type-title tabular-nums">{total}</span>
            <span className="type-caption text-text-2">
              <T en={total === 1 ? "person" : "people"} hi={total === 1 ? "व्यक्ति" : "लोग"} />
            </span>
          </p>
        </div>
        <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-line">
          {ROWS.map(
            (r) =>
              outcome[r.state] > 0 && (
                <span key={r.state} className={r.bar} style={{ flexGrow: outcome[r.state] }} />
              ),
          )}
        </div>
      </div>
      <dl className="divide-y divide-line border-t border-line">
        {ROWS.map((r) => (
          <div key={r.state} className="flex min-h-11 items-center gap-3 px-4 py-2">
            <span
              aria-hidden
              className={`grid size-6 shrink-0 place-items-center rounded-tag ${r.tint}`}
            >
              <StateGlyph state={r.state} />
            </span>
            <dt className="type-body-sm min-w-0 flex-1 truncate">
              <T en={r.label} hi={r.hi} />
            </dt>
            <dd
              className={`type-heading tabular-nums ${outcome[r.state] ? "" : "text-text-3"}`}
              data-testid={`tally-${r.state}`}
            >
              {outcome[r.state]}
            </dd>
          </div>
        ))}
      </dl>
      <p className="type-caption border-t border-line px-4 py-2.5 text-text-2">
        <T
          en={`${outcome.revisits} ${outcome.revisits === 1 ? "revisit" : "revisits"}, ${outcome.revisitsSheltered} ended in a bed`}
          hi={`${outcome.revisits} बार दोबारा गए, ${outcome.revisitsSheltered} बिस्तर तक पहुँचे`}
        />
      </p>
    </section>
  );
}
