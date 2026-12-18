"use client";

import { useMemo, useState } from "react";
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
import { T, W } from "./T";
import { StateGlyph } from "./StateGlyph";

type Col = "state" | "stop" | "people" | "shelter" | "van" | "step" | "time";
// Widths add up to the 360px left panel. Shelter takes what is left.
const COLS: { id: Col; label: string; hi: string; num?: boolean; w?: string }[] = [
  { id: "state", label: "", hi: "", w: "w-7" },
  { id: "stop", label: "Stop", hi: "स्टॉप", w: "w-11" },
  { id: "people", label: "People", hi: "लोग", num: true, w: "w-14" },
  { id: "shelter", label: "Shelter", hi: "आश्रय" },
  { id: "van", label: "Van", hi: "वैन", num: true, w: "w-10" },
  { id: "step", label: "Step", hi: "कदम", w: "w-24" },
  { id: "time", label: "Time", hi: "समय", num: true, w: "w-14" },
];

// Escalations and medical handoffs first, then the rest by van and stop.
const URGENT: Display[] = ["escalated", "medical"];
const lastAt = (s: Stop) => s.history?.at(-1)?.at ?? "";

export function RegisterTable({
  stops,
  selected,
  onSelect,
}: {
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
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
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <label htmlFor="state-filter" className="type-label text-text-2">
          <T en="State" hi="स्थिति" />
        </label>
        <select
          id="state-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Display | "all")}
          className="type-body-sm min-h-8 rounded-control border border-line-strong bg-surface px-2 text-text"
        >
          <option value="all">{lang === "hi" ? "सभी" : "All"}</option>
          {present.map((d) => (
            <option key={d} value={d}>
              {lang === "hi" ? WORDS_HI[d] : WORDS[d]}
            </option>
          ))}
        </select>
      </div>
      <div className="min-h-0 overflow-auto">
        <table className="w-full table-fixed border-collapse" data-testid="register-table">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="border-b border-line">
              {COLS.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  aria-sort={
                    sort?.col === c.id ? (sort.dir === 1 ? "ascending" : "descending") : "none"
                  }
                  className={`type-label h-10 px-1.5 font-[500] text-text-2 ${c.w ?? ""} ${c.num ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    className="rounded-control"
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
                  className={`cursor-pointer border-b border-line transition-colors duration-[120ms] ${isSel ? "bg-surface-sunken font-[500]" : "hover:bg-surface-sunken"}`}
                  data-testid="register-row"
                  data-stop={key}
                  data-state={d}
                >
                  <td className="px-1.5">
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
                  <td className="type-body-sm px-1.5 py-2.5 break-words" title={s.shelter?.name}>
                    {s.shelter?.name ?? <T en="None" hi="कोई नहीं" />}
                  </td>
                  <td className="type-mono px-1.5 text-right">{s.van}</td>
                  <td className="type-body-sm px-1.5 py-2.5" title={stepOf(s)}>
                    <W w={stepWordsOf(s)} />
                  </td>
                  <td className="type-mono px-1.5 text-right">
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
