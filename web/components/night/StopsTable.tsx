"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  displayOf,
  stepOf,
  stepWordsOf,
  stopLabel,
  WORDS,
  WORDS_HI,
  wordsOf,
  type Display,
  type Stop,
} from "@/lib/night";
import { useLang } from "@/lib/lang";
import { T, W } from "@/components/T";
import { StateGlyph } from "@/components/StateGlyph";

type Col = "state" | "stop" | "people" | "shelter" | "step";
// The stop number already names the van and the step log holds the times,
// so the replay keeps five columns. Shelter takes what is left.
const COLS: { id: Col; label: string; hi: string; num?: boolean; w?: string }[] = [
  { id: "state", label: "", hi: "", w: "w-9 pl-4" },
  { id: "stop", label: "Stop", hi: "स्टॉप", w: "w-12" },
  { id: "people", label: "People", hi: "लोग", num: true, w: "w-14" },
  { id: "shelter", label: "Shelter", hi: "आश्रय" },
  { id: "step", label: "Step", hi: "कदम", w: "w-[104px] pr-4" },
];

// Escalations and medical handoffs first, then the rest by van and stop.
const URGENT: Display[] = ["escalated", "medical"];

// The stops as they stood at the chosen step of the replay.
export function StopsTable({
  stops,
  selected,
  onSelect,
  lead,
}: {
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
  lead?: ReactNode;
}) {
  const [sort, setSort] = useState<{ col: Col; dir: 1 | -1 } | null>(null);
  const [filter, setFilter] = useState<Display | "all">("all");

  const rows = useMemo(() => {
    const val = (s: Stop, c: Col): string | number => {
      switch (c) {
        case "state":
          return WORDS[displayOf(s.state)];
        case "stop":
          return s.van * 1000 + s.stop * 10 + (s.revisit ? 1 : 0);
        case "people":
          return s.people;
        case "shelter":
          return s.shelter?.name ?? "";
        case "step":
          return stepOf(s);
      }
    };
    const list = stops.filter((s) => filter === "all" || displayOf(s.state) === filter);
    return [...list].sort((a, b) => {
      if (sort) {
        const x = val(a, sort.col);
        const y = val(b, sort.col);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
      }
      const ua = URGENT.includes(displayOf(a.state)) ? 0 : 1;
      const ub = URGENT.includes(displayOf(b.state)) ? 0 : 1;
      return ua - ub || (val(a, "stop") as number) - (val(b, "stop") as number);
    });
  }, [stops, sort, filter]);

  const lang = useLang();
  const present = [...new Set(stops.map((s) => displayOf(s.state)))];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4">
        {lead && <div className="mr-auto min-w-0">{lead}</div>}
        <label htmlFor="state-filter" className={lead ? "sr-only" : "type-caption text-text-2"}>
          <T en="State" hi="स्थिति" />
        </label>
        <select
          id="state-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Display | "all")}
          className="type-label h-8 rounded-full border border-line bg-surface px-3 text-text shadow-[var(--highlight),var(--sh-xs)]"
        >
          <option value="all">{lang === "hi" ? "सभी" : "All"}</option>
          {present.map((d) => (
            <option key={d} value={d}>
              {lang === "hi" ? WORDS_HI[d] : WORDS[d]}
            </option>
          ))}
        </select>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse" data-testid="register-table">
          <thead className="sticky top-0 z-10 bg-panel shadow-[inset_0_-1px_0_var(--line)]">
            <tr>
              {COLS.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  aria-sort={
                    sort?.col === c.id ? (sort.dir === 1 ? "ascending" : "descending") : "none"
                  }
                  className={`type-caption h-9 px-1.5 font-[500] text-text-3 ${c.w ?? ""} ${c.num ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    className="rounded-control hover:text-text"
                    onClick={() =>
                      setSort((s) =>
                        s?.col === c.id
                          ? { col: c.id, dir: s.dir === 1 ? -1 : 1 }
                          : { col: c.id, dir: 1 },
                      )
                    }
                  >
                    {c.label ? (
                      <T en={c.label} hi={c.hi} />
                    ) : (
                      <span className="sr-only">
                        <T en="State" hi="स्थिति" />
                      </span>
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const key = stopLabel(s);
              const d = displayOf(s.state);
              const isSel = selected === key;
              return (
                <tr
                  key={key}
                  onClick={() => onSelect(key)}
                  className={`row-in cursor-pointer border-b border-line transition-colors duration-[120ms] last:border-b-0 ${isSel ? "bg-brand-tint font-[500] shadow-[inset_2px_0_0_var(--brand)]" : "hover:bg-surface-sunken"}`}
                  data-testid="register-row"
                  data-stop={key}
                  data-state={d}
                >
                  <td className="pr-1.5 pl-4">
                    <span className="sr-only">
                      <W w={wordsOf(d)} />
                    </span>
                    <StateGlyph state={d} />
                  </td>
                  <td className="type-mono px-1.5">
                    <button type="button" className="rounded-control" onClick={() => onSelect(key)}>
                      {key}
                    </button>
                  </td>
                  <td className="type-mono px-1.5 text-right">{s.people}</td>
                  <td className="type-body-sm px-1.5 py-2" title={s.shelter?.name}>
                    {s.shelter?.name ?? (
                      <span className="text-text-2">
                        <T en="None" hi="कोई नहीं" />
                      </span>
                    )}
                  </td>
                  <td className="type-body-sm py-2 pr-4 pl-1.5" title={stepOf(s)}>
                    <W w={stepWordsOf(s)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
