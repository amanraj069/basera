import type { ShelterTonight } from "@/lib/api";
import { shortDate } from "@/lib/api";
import { DataTag } from "./DataTag";

// One shelter by drive time. A line between rows, no card per row.
export function ShelterRow({ s }: { s: ShelterTonight }) {
  const bedsSource =
    s.freeBedsTag === "LIVE"
      ? "Set by the caretaker tonight"
      : `Capacity minus the night of ${s.basedOn ? shortDate(s.basedOn) : "unknown"}, from the Delhi shelter board public occupancy page`;
  return (
    <li
      className="grid min-h-16 grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-line py-2 last:border-b-0"
      data-testid="shelter-row"
    >
      <div className="min-w-0">
        <p className="type-heading truncate">{s.name ?? `Shelter ${s.code}`}</p>
        <p className="type-body-sm text-text-2">{[s.type, s.zone].filter(Boolean).join(", ")}</p>
      </div>
      <span className="type-mono text-right text-text-2">{s.driveMinutes} min</span>
      <span className="flex items-center justify-end gap-2">
        <span className="font-mono text-[18px] leading-[26px] font-[500] tabular-nums">
          {s.freeBeds ?? "?"}
        </span>
        <DataTag tag={s.freeBedsTag} source={bedsSource} align="end" />
      </span>
    </li>
  );
}
