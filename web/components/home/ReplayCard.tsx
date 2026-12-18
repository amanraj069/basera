"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { getJson } from "@/lib/api";
import type { Words } from "@/lib/lang";
import { escalationWords, reasonWords, stepWordsOf, displayOf, type Stop } from "@/lib/night";
import { stopsAt, type Replay, type SavedReplay } from "@/lib/replay";
import { StateGlyph } from "../StateGlyph";
import { DataTag } from "../DataTag";
import { Skeleton } from "../States";
import { T, W } from "../T";

const TICK_MS = 250;
// A night plays back in about 30 seconds, never slower than real time.
const TARGET_MS = 30_000;

const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `+${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function noteOf(s: Stop): Words | null {
  switch (s.state) {
    case "planned":
      return { en: "Waiting for the officer to approve", hi: "अफ़सर की मंज़ूरी का इंतज़ार" };
    case "approved":
      return { en: "Waiting for a crew to accept", hi: "क्रू के स्वीकार करने का इंतज़ार" };
    case "accepted":
      return { en: "Van on the way", hi: "वैन रास्ते में" };
    case "picked_up":
      return {
        en: "Waiting for the caretaker to confirm",
        hi: "देखभालकर्ता की पुष्टि का इंतज़ार",
      };
    case "sheltered":
      return {
        en: `Bed given, ${s.people} ${s.people === 1 ? "person" : "people"}`,
        hi: `बिस्तर दिया, ${s.people} ${s.people === 1 ? "व्यक्ति" : "लोग"}`,
      };
    case "medical":
      return {
        en: "Crew called 112, not counted as sheltered",
        hi: "क्रू ने 112 पर कॉल किया, आश्रय में नहीं गिना गया",
      };
    case "revisit_queued": {
      const r = reasonWords(s.refusalReason);
      return { en: `${r.en}. Revisit queued`, hi: `${r.hi}। फिर जाना है` };
    }
    case "refused":
      return s.refusalReason ? reasonWords(s.refusalReason) : null;
    case "escalated":
      return s.escalatedBecause ? escalationWords(s.escalatedBecause) : null;
    default:
      return null;
  }
}

// The newest saved night, played back in the browser from its real events.
export function ReplayCard() {
  const { data: saved, error: listError } = useSWR<{ replays: SavedReplay[] }>("/replays", getJson);
  const newest = saved?.replays[0];
  const key = newest ? `/replay/${newest.night}?run=${encodeURIComponent(newest.runId)}` : null;
  const { data: replay, error } = useSWR<Replay>(key, getJson);

  return (
    <section
      aria-labelledby="replay-card-title"
      className="min-w-0 flex-[1.8_1_560px] overflow-hidden rounded-panel bg-surface shadow-float"
      data-testid="replay-card"
    >
      {listError || error ? (
        <Frame>
          <p className="type-body-sm p-5 text-text-2">
            <T
              en="The demo night did not load. The full replay page tries again."
              hi="डेमो रात लोड नहीं हुई। पूरे रीप्ले पेज पर फिर कोशिश होती है।"
            />
          </p>
        </Frame>
      ) : saved && !newest ? (
        <Frame>
          <p className="type-body-sm p-5 text-text-2">
            <T
              en="No night has been saved yet. A night is saved here when it closes at 04:00."
              hi="अभी कोई रात सेव नहीं हुई। रात सुबह 4 बजे खत्म होने पर यहाँ सेव होती है।"
            />
          </p>
        </Frame>
      ) : !replay ? (
        <Frame>
          <div className="flex flex-col gap-3 p-5" data-testid="loading">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </Frame>
      ) : (
        <Playback replay={replay} />
      )}
    </section>
  );
}

function Frame({
  children,
  clock,
  extra,
}: {
  children: React.ReactNode;
  clock?: string;
  extra?: React.ReactNode;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-4">
        <h2 id="replay-card-title" className="type-body font-[600]">
          <T en="Control room" hi="कंट्रोल रूम" />
        </h2>
        {clock && <span className="type-mono font-[500]">{clock}</span>}
        {extra}
      </div>
      {children}
    </>
  );
}

function Playback({ replay }: { replay: Replay }) {
  const times = useMemo(
    () => replay.events.map((e) => new Date(e.at).getTime()).sort((a, b) => a - b),
    [replay],
  );
  const start = times[0] ?? 0;
  const length = (times[times.length - 1] ?? start) - start;
  const speed = Math.max(1, Math.round(length / TARGET_MS));
  const [offset, setOffset] = useState(0);
  const [run, setRun] = useState(0);

  const play = useCallback(() => {
    setOffset(0);
    setRun((r) => r + 1);
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOffset(length);
      return;
    }
    const id = setInterval(() => {
      setOffset((o) => {
        const next = Math.min(length, o + TICK_MS * speed);
        if (next >= length) clearInterval(id);
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [length, speed, run]);

  const at = new Date(start + offset).toISOString();
  const stops = stopsAt(replay.stops, at).sort(
    (a, b) => a.van - b.van || a.stop - b.stop || Number(a.revisit) - Number(b.revisit),
  );
  const inside = stops.filter((s) => s.state === "sheltered").reduce((n, s) => n + s.people, 0);
  const medical = stops.filter((s) => s.state === "medical").reduce((n, s) => n + s.people, 0);
  const done = offset >= length;
  const replayHref = `/night?date=${replay.night}&run=${encodeURIComponent(replay.runId)}`;

  return (
    <Frame
      clock={mmss(offset)}
      extra={
        <>
          <span className="type-body-sm text-text-2">
            <T
              en={`${replay.demo ? "Demo night" : "Saved night"}, played back at ${speed}x`}
              hi={`${replay.demo ? "डेमो रात" : "सेव की गई रात"}, ${speed} गुना तेज़`}
            />
          </span>
          {replay.severity === "severe" && (
            <span className="type-tag rounded-tag bg-ink px-1.5 py-0.5 text-on-ink">
              <T en="SEVERE NIGHT" hi="बहुत ठंडी रात" />
            </span>
          )}
          <span className="ml-auto">
            <DataTag
              tag={replay.tag}
              align="end"
              source="A saved night replayed from its events. People and reports are simulated."
            />
          </span>
        </>
      }
    >
      <table className="w-full border-collapse" data-testid="replay-card-table">
        <thead>
          <tr className="type-label text-text-2">
            <th scope="col" className="h-10 pl-5 text-left font-[500]">
              <T en="Stop" hi="स्टॉप" />
            </th>
            <th scope="col" className="h-10 px-2 text-left font-[500]">
              <T en="State" hi="स्थिति" />
            </th>
            <th scope="col" className="h-10 px-2 text-left font-[500] max-sm:hidden">
              <T en="Shelter" hi="आश्रय" />
            </th>
            <th scope="col" className="h-10 pr-5 text-right font-[500]">
              <T en="At" hi="समय" />
            </th>
          </tr>
        </thead>
        <tbody>
          {stops.map((s) => {
            const note = noteOf(s);
            const last = s.history?.[s.history.length - 1]?.at;
            const d = displayOf(s.state);
            return (
              <tr
                key={`${s.van}.${s.stop}.${s.revisit}`}
                className={`border-t border-line align-top transition-colors duration-[120ms] ${
                  d === "sheltered" ? "bg-sheltered-tint" : ""
                }`}
                data-testid="replay-card-row"
                data-state={s.state}
              >
                <td className="type-mono py-3 pl-5 whitespace-nowrap">
                  {s.van}.{s.stop}
                  {s.revisit && (
                    <span className="type-body-sm block text-text-2">
                      <T en="revisit" hi="फिर से" />
                    </span>
                  )}
                </td>
                <td className="px-2 py-3">
                  <span
                    className="type-body-sm inline-flex items-center gap-2 font-[500]"
                    style={{ color: d === "refused" ? undefined : `var(--${glyphColour(d)})` }}
                  >
                    <StateGlyph state={d} />
                    <W w={stepWordsOf(s)} />
                  </span>
                  {note && (
                    <span className="type-body-sm block text-text-2">
                      <W w={note} />
                    </span>
                  )}
                </td>
                <td className="type-body-sm max-w-[220px] truncate px-2 py-3 max-sm:hidden">
                  {s.shelter?.name ?? ""}
                </td>
                <td className="type-mono py-3 pr-5 text-right text-text-2">
                  {last ? mmss(new Date(last).getTime() - start) : ""}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4">
        <p className="type-body-sm mr-auto text-text-2" data-testid="replay-card-tally">
          <T
            en={`${inside} ${inside === 1 ? "person" : "people"} inside. Medical handoff ${medical}, not counted as sheltered.`}
            hi={`${inside} ${inside === 1 ? "व्यक्ति" : "लोग"} अंदर। मेडिकल मदद ${medical}, आश्रय में नहीं गिने गए।`}
          />
        </p>
        <button
          type="button"
          onClick={play}
          disabled={!done}
          className="type-body-sm min-h-9 rounded-control bg-panel px-3 font-[500] hover:bg-surface-sunken disabled:opacity-50"
        >
          <T en="Play again" hi="फिर चलाएँ" />
        </button>
        <Link
          href={replayHref}
          className="type-body-sm rounded-control px-1 font-[500] text-brand hover:underline"
        >
          <T en="Open the full replay →" hi="पूरा रीप्ले खोलें →" />
        </Link>
      </div>
    </Frame>
  );
}

function glyphColour(d: ReturnType<typeof displayOf>): string {
  if (d === "medical") return "escalated";
  if (d === "revisit") return "waiting";
  if (d === "not_started") return "text-2";
  return d;
}
