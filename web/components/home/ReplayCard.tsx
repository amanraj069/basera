"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { getJson } from "@/lib/api";
import type { Words } from "@/lib/lang";
import { escalationWords, reasonWords, stepWordsOf, displayOf, type Stop } from "@/lib/night";
import { stopsAt, type Replay, type SavedReplay } from "@/lib/replay";
import { StateIcon } from "../StateGlyph";
import { DataTag } from "../DataTag";
import { Skeleton } from "../States";
import { T, W } from "../T";
import { Arrow } from "../Arrow";
import { Icon } from "../icons/Icon";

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

// A floating panel over the map.
export const ISLAND =
  "rounded-panel bg-surface/90 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)] backdrop-blur-xl";

// The newest saved night, played back in the browser from its real events.
// It floats over the shelter map as a stack of islands: the clock, the stops
// and the count.
export function ReplayCard() {
  const { data: saved, error: listError } = useSWR<{ replays: SavedReplay[] }>("/replays", getJson);
  const newest = saved?.replays[0];
  const key = newest ? `/replay/${newest.night}?run=${encodeURIComponent(newest.runId)}` : null;
  const { data: replay, error } = useSWR<Replay>(key, getJson);

  return (
    <section
      aria-labelledby="replay-card-title"
      className={`${ISLAND} relative z-10 m-3 flex min-w-0 flex-col p-5 md:absolute md:inset-y-5 md:left-5 md:m-0 md:w-[calc(59%-20px)] md:p-6`}
      data-testid="replay-card"
    >
      {listError || error ? (
        <Message>
          <T
            en="The saved night did not load. The full replay page tries again."
            hi="सेव की गई रात लोड नहीं हुई। पूरे रीप्ले पेज पर फिर कोशिश होती है।"
          />
        </Message>
      ) : saved && !newest ? (
        <Message>
          <T
            en="No night has been saved yet. A night is saved here when it closes at 04:00."
            hi="अभी कोई रात सेव नहीं हुई। रात सुबह 4 बजे खत्म होने पर यहाँ सेव होती है।"
          />
        </Message>
      ) : !replay ? (
        <>
          <Head />
          <div className="mt-5 flex flex-col gap-3" data-testid="loading">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </>
      ) : (
        <Playback replay={replay} />
      )}
    </section>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Head />
      <p className="type-body-sm mt-5 text-text-2">{children}</p>
    </>
  );
}

function Head({ clock, extra }: { clock?: string; extra?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="replay-card-title" className="type-heading">
          <T en="Control room" hi="कंट्रोल रूम" />
        </h2>
        {clock && <span className="type-mono font-[500] tabular-nums">{clock}</span>}
      </div>
      {extra && (
        <div className="type-caption mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-text-2">
          {extra}
        </div>
      )}
    </div>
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
    <>
      <Head
        clock={mmss(offset)}
        extra={
          <>
            <span>
              <T
                en={`Saved night, played back at ${speed}x`}
                hi={`सेव की गई रात, ${speed} गुना तेज़`}
              />
            </span>
            {replay.severity === "severe" && (
              <span className="text-waiting">
                <T en="Severe cold" hi="कड़ी ठंड" />
              </span>
            )}
            <DataTag
              tag={replay.tag}
              source="A saved night replayed from its events. People and reports are simulated."
            />
          </>
        }
      />
      <ol
        className="-mx-2.5 mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_88%,transparent)] max-md:max-h-[360px]"
        data-testid="replay-card-table"
        aria-label="Stops"
      >
        {stops.map((s) => {
          const note = noteOf(s);
          const last = s.history?.[s.history.length - 1]?.at;
          const d = displayOf(s.state);
          return (
            <li
              key={`${s.van}.${s.stop}.${s.revisit}`}
              className="row-in flex items-start gap-3 rounded-control px-2.5 py-2.5 transition-colors duration-[120ms] hover:bg-surface-sunken"
              data-testid="replay-card-row"
              data-state={s.state}
            >
              <span className="type-mono w-7 shrink-0 pt-px text-text-3">
                {s.van}.{s.stop}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className="type-body-sm flex items-center gap-1.5 font-[500]"
                  style={{ color: d === "refused" ? undefined : `var(--${glyphColour(d)})` }}
                >
                  <StateIcon state={d} />
                  <W w={stepWordsOf(s)} />
                  {s.revisit && (
                    <span className="type-caption rounded-tag bg-surface-sunken px-1.5 font-[400] text-text-2">
                      <T en="revisit" hi="फिर से" />
                    </span>
                  )}
                </span>
                {note && (
                  <span className="type-caption block truncate text-text-2">
                    <W w={note} />
                  </span>
                )}
                {s.shelter?.name && (
                  <span className="type-caption block truncate text-text-3">{s.shelter.name}</span>
                )}
              </span>
              <span className="type-mono shrink-0 pt-px text-text-3 tabular-nums">
                {last ? mmss(new Date(last).getTime() - start) : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex items-center gap-3 pt-1">
        <p className="type-caption mr-auto text-text-2" data-testid="replay-card-tally">
          <T
            en={`${inside} ${inside === 1 ? "person" : "people"} inside. Medical handoff ${medical}, not counted as sheltered.`}
            hi={`${inside} ${inside === 1 ? "व्यक्ति" : "लोग"} अंदर। मेडिकल मदद ${medical}, आश्रय में नहीं गिने गए।`}
          />
        </p>
        <button
          type="button"
          onClick={play}
          disabled={!done}
          aria-label="Play again"
          title="Play again"
          className="grid size-8 shrink-0 place-items-center rounded-control text-text-2 transition-colors hover:bg-surface-sunken hover:text-text disabled:opacity-40"
        >
          <Icon name="refresh" size={16} />
        </button>
        <Link
          href={replayHref}
          aria-label="Open the full replay"
          className="group type-label inline-flex shrink-0 items-center gap-1 rounded-control text-brand hover:text-brand-hover"
        >
          <T fixed en="Full replay" hi="पूरा रीप्ले" />
          <Arrow />
        </Link>
      </div>
    </>
  );
}

function glyphColour(d: ReturnType<typeof displayOf>): string {
  if (d === "medical") return "escalated";
  if (d === "revisit") return "waiting";
  if (d === "not_started") return "text-2";
  return d;
}
