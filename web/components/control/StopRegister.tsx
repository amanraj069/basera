"use client";

import { useMemo, useState, type ReactNode } from "react";
import { istTime } from "@/lib/api";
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

type Col = "state" | "stop" | "people" | "shelter" | "van" | "step" | "time";
// Fixed widths for the short columns. Shelter takes what is left. Van and
// Time drop out on a phone so the shelter name keeps its room.
const COLS: { id: Col; label: string; hi: string; num?: boolean; w?: string; wide?: boolean }[] = [
  { id: "state", label: "", hi: "", w: "w-10" },
  { id: "stop", label: "Stop", hi: "स्टॉप", w: "w-12 sm:w-24" },
  { id: "people", label: "People", hi: "लोग", num: true, w: "w-14 sm:w-16" },
  { id: "shelter", label: "Shelter", hi: "आश्रय" },
  { id: "van", label: "Van", hi: "वैन", num: true, w: "w-14", wide: true },
  { id: "step", label: "Step", hi: "कदम", w: "w-24 sm:w-44" },
  { id: "time", label: "Time", hi: "समय", num: true, w: "w-20", wide: true },
];
const CELL = "px-1.5 first:pl-4 last:pr-4";

// Escalations and medical handoffs first, then the rest by van and stop.
const URGENT: Display[] = ["escalated", "medical"];
const lastAt = (s: Stop) => s.history?.at(-1)?.at ?? "";

// The control room's stop table. The title and the state filter share one bar.
export function StopRegister({
  stops,
  selected,
  onSelect,
  head,
}: {
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
  head: ReactNode;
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
        case "van":
          return s.van;
        case "step":
          return stepOf(s);
        case "time":
          return lastAt(s);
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
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <div className="flex min-w-0 items-center gap-2">{head}</div>
        <div className="flex shrink-0 items-center gap-2">
          <label htmlFor="state-filter" className="type-label text-text-2">
            <T en="State" hi="स्थिति" />
          </label>
          <select
            id="state-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as Display | "all")}
            className="type-body-sm h-8 rounded-control border border-line bg-surface px-2.5 text-text shadow-[var(--highlight),var(--sh-xs)] transition-colors duration-150 hover:border-line-strong"
          >
            <option value="all">{lang === "hi" ? "सभी" : "All"}</option>
            {present.map((d) => (
              <option key={d} value={d}>
                {lang === "hi" ? WORDS_HI[d] : WORDS[d]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="min-h-0 overflow-auto">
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
                  className={`type-caption h-9 font-[500] text-text-2 ${CELL} ${c.w ?? ""} ${c.wide ? "max-sm:hidden" : ""} ${c.num ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    className="rounded-control transition-colors duration-150 hover:text-text"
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
                  aria-current={isSel ? "true" : undefined}
                  className={`h-11 cursor-pointer border-b border-line transition-colors duration-150 last:border-b-0 ${isSel ? "bg-surface-sunken font-[500]" : "hover:bg-panel"}`}
                  data-testid="register-row"
                  data-stop={key}
                  data-state={d}
                >
                  <td className={`${CELL} ${isSel ? "shadow-[inset_2px_0_0_var(--text)]" : ""}`}>
                    <span className="sr-only">
                      <W w={wordsOf(d)} />
                    </span>
                    <StateGlyph state={d} />
                  </td>
                  <td className={`type-mono sm:whitespace-nowrap ${CELL}`}>
                    <button type="button" className="rounded-control" onClick={() => onSelect(key)}>
                      {key}
                    </button>
                  </td>
                  <td className={`type-mono text-right ${CELL}`}>{s.people}</td>
                  <td
                    className={`type-body-sm py-2 max-sm:break-words sm:truncate ${CELL}`}
                    title={s.shelter?.name}
                  >
                    {s.shelter?.name ?? <T en="None" hi="कोई नहीं" />}
                  </td>
                  <td className={`type-mono text-right max-sm:hidden ${CELL}`}>{s.van}</td>
                  <td className={`type-body-sm py-2 ${CELL}`} title={stepOf(s)}>
                    <W w={stepWordsOf(s)} />
                  </td>
                  <td className={`type-mono text-right max-sm:hidden ${CELL}`}>
                    {lastAt(s) ? istTime(lastAt(s)) : ""}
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
