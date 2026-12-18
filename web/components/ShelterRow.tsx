import type { ShelterTonight } from "@/lib/api";
import { shortDate } from "@/lib/api";
import { DataTag } from "./DataTag";
import { T } from "./T";

// One shelter by drive time. A line between rows, no card per row. The
// marker is the order in the list and nothing more.
export function ShelterRow({ s, i }: { s: ShelterTonight; i: number }) {
  const night = s.basedOn ? shortDate(s.basedOn) : null;
  const bedsSource =
    s.freeBedsTag === "LIVE"
      ? { en: "Set by the caretaker tonight", hi: "आज रात देखभालकर्ता ने दर्ज किया" }
      : {
          en: `Capacity minus the night of ${night ?? "unknown"}, from the Delhi shelter board public occupancy page`,
          hi: `क्षमता में से ${night ?? "अज्ञात"} की रात घटाकर, दिल्ली आश्रय बोर्ड के सार्वजनिक भराई पेज से`,
        };
  const sub = [s.type, s.zone].filter(Boolean).join(", ");
  const has = (s.freeBeds ?? 0) > 0;
  return (
    <li
      className="row-in grid min-h-[52px] grid-cols-[28px_minmax(0,1fr)_72px_64px] items-center gap-4 border-b border-line px-5 py-1.5 transition-colors duration-150 last:border-b-0 hover:bg-panel max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:gap-3 max-sm:px-4"
      style={{ animationDelay: `${i * 40}ms` }}
      data-testid="shelter-row"
    >
      <span
        aria-hidden="true"
        className="type-label grid size-7 place-items-center rounded-full bg-surface-sunken text-text-2 tabular-nums max-sm:hidden"
      >
        {i + 1}
      </span>
      <div className="min-w-0">
        <p className="type-heading truncate">
          {s.name ?? <T en={`Shelter ${s.code}`} hi={`आश्रय ${s.code}`} />}
        </p>
        {sub && <p className="type-caption truncate text-text-2">{sub}</p>}
      </div>
      <span className="type-mono text-right text-text-2">
        {s.driveMinutes} <T en="min" hi="मिनट" />
      </span>
      <span className="flex items-center justify-end">
        {/* Keyed on the count, so a changed number settles in again. */}
        <span
          key={s.freeBeds ?? "none"}
          className={`row-in inline-flex h-8 min-w-12 items-center justify-center rounded-control px-2.5 font-mono text-[16px] font-[500] tabular-nums ${
            has ? "bg-brand-tint text-brand" : "bg-surface-sunken text-text-2"
          }`}
        >
          {s.freeBeds ?? "?"}
        </span>
        <DataTag tag={s.freeBedsTag} source={bedsSource} align="end" />
      </span>
    </li>
  );
}
