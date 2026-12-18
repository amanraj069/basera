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
import { Icon } from "../icons/Icon";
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
      return { en: "Waiting for the caretaker", hi: "देखभालकर्ता का इंतज़ार" };
    case "sheltered":
      return null;
    case "medical":
      return { en: "Crew called 112, not counted", hi: "क्रू ने 112 पर कॉल किया, नहीं गिना" };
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
// A fixed 560 by 440 window in every state, so the hero never moves.
export function ReplayCard() {
  const { data: saved, error: listError } = useSWR<{ replays: SavedReplay[] }>("/replays", getJson);
  const newest = saved?.replays[0];
  const key = newest ? `/replay/${newest.night}?run=${encodeURIComponent(newest.runId)}` : null;
  const { data: replay, error } = useSWR<Replay>(key, getJson);

  return (
    <section
      aria-labelledby="replay-card-title"
      className="relative h-[440px] w-full max-w-[560px] justify-self-end max-lg:justify-self-stretch"
      data-testid="replay-card"
    >
      <Corners />
      <div className="relative flex h-full flex-col overflow-hidden rounded-window border border-frame-line bg-[#0a0e12] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_40px_80px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex h-10 shrink-0 items-center gap-2.5 border-b border-line px-4">
          <span className="live-dot size-1.5 rounded-full bg-glow" aria-hidden="true" />
          <h2 id="replay-card-title" className="type-label">
            <T fixed en="Night replay" hi="रात का रीप्ले" />
          </h2>
          {replay?.severity === "severe" && (
            <span className="type-caption text-text-3">
              · <T en="severe night" hi="बहुत ठंडी रात" />
            </span>
          )}
          <Link
            href={
              replay
                ? `/night?date=${replay.night}&run=${encodeURIComponent(replay.runId)}`
                : "/night"
            }
            className="group type-label ml-auto inline-flex items-center gap-1 rounded-control text-text-2 hover:text-text"
          >
            <T fixed en="Open" hi="खोलें" />
            <Icon
              name="arrow-up-right"
              size={16}
              className="transition-transform duration-150 group-hover:translate-x-px group-hover:-translate-y-px"
            />
          </Link>
        </div>
        <p
          className="type-caption flex h-7 shrink-0 items-center gap-2 bg-white/[0.06] px-4 text-text-2"
          data-testid="demo-banner-strip"
        >
          <T
            en="Simulated night. People and reports are SIMULATED."
            hi="सिम्युलेटेड रात। लोग और सूचनाएँ सिम्युलेटेड हैं।"
          />
        </p>
        {listError || error ? (
          <Note>
            <T
              en="The saved night did not load. The full replay page tries again."
              hi="सेव की गई रात लोड नहीं हुई। पूरे रीप्ले पेज पर फिर कोशिश होती है।"
            />
          </Note>
        ) : saved && !newest ? (
          <Note>
            <T
              en="No night has been saved yet. A night is saved here when it closes at 04:00."
              hi="अभी कोई रात सेव नहीं हुई। रात सुबह 4 बजे खत्म होने पर यहाँ सेव होती है।"
            />
          </Note>
        ) : !replay ? (
          <div className="flex flex-col gap-3 p-4" data-testid="loading">
            <Skeleton className="h-10 w-full" />
            <div className="grid grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : (
          <Playback replay={replay} />
        )}
      </div>
    </section>
  );
}

// Ventiq style crop marks just outside the window.
function Corners() {
  const c = "absolute size-3 border-frame-line";
  return (
    <span aria-hidden="true">
      <span className={`${c} -top-3 -left-3 border-t border-l`} />
      <span className={`${c} -top-3 -right-3 border-t border-r`} />
      <span className={`${c} -bottom-3 -left-3 border-b border-l`} />
      <span className={`${c} -right-3 -bottom-3 border-r border-b`} />
    </span>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-center">
      <p className="type-body-sm max-w-[30em] text-text-2">{children}</p>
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
  const stops = stopsAt(replay.stops, at);
  const sum = (f: (s: Stop) => boolean) => stops.filter(f).reduce((n, s) => n + s.people, 0);
  const inside = sum((s) => s.state === "sheltered");
  const medical = sum((s) => s.state === "medical");
  const saidNo = sum((s) => s.state === "refused" || s.state === "revisit_queued");
  const escalated = stops.filter((s) => s.state === "escalated").length;
  const done = offset >= length;
  const lastOf = (s: Stop) => s.history?.[s.history.length - 1]?.at ?? "";
  // The newest change sits on top, like a live feed.
  const rows = [...stops].sort((a, b) => lastOf(b).localeCompare(lastOf(a)));
  const ticks = replay.events.map((e) => ({
    at: length ? (new Date(e.at).getTime() - start) / length : 0,
    state: e.state ? displayOf(e.state) : null,
  }));
  const progress = length ? offset / length : 1;

  const counters: { w: Words; n: number; id: string }[] = [
    { w: { en: "Given a bed", hi: "बिस्तर मिला" }, n: inside, id: "sheltered" },
    { w: { en: "Said no", hi: "मना किया" }, n: saidNo, id: "refused" },
    { w: { en: "Medical handoff", hi: "मेडिकल मदद" }, n: medical, id: "medical" },
    { w: { en: "Escalated", hi: "आगे भेजा गया" }, n: escalated, id: "escalated" },
  ];

  return (
    <>
      <div className="shrink-0 px-4 pt-4">
        <div className="relative h-1 rounded-full bg-white/[0.08]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-brand"
            style={{ width: `${progress * 100}%` }}
          />
          {ticks.map(
            (t, i) =>
              t.state &&
              t.at <= progress && (
                <span
                  key={i}
                  aria-hidden="true"
                  className="absolute top-1/2 size-1.5 -translate-1/2 rounded-full"
                  style={{
                    left: `${t.at * 100}%`,
                    background: `var(--${t.state === "medical" ? "escalated" : t.state === "revisit" ? "waiting" : t.state === "not_started" ? "text-3" : t.state})`,
                  }}
                />
              ),
          )}
        </div>
        <div className="type-mono mt-2 flex justify-between text-text-3">
          <span>22:00</span>
          <span className="text-text-2">
            {mmss(offset)} <T en={`at ${speed}x`} hi={`${speed} गुना`} />
          </span>
          <span>04:00</span>
        </div>
      </div>
      <dl className="grid shrink-0 grid-cols-4 gap-px mt-3 border-y border-line bg-line">
        {counters.map((c) => (
          <div key={c.id} className="flex flex-col gap-1 bg-[#0a0e12] px-4 py-3">
            <dt className="type-caption truncate text-text-3">
              <W w={c.w} />
            </dt>
            <dd className="num-lg" data-testid={`replay-count-${c.id}`}>
              {c.n}
            </dd>
          </div>
        ))}
      </dl>
      <DataTag
        tag={replay.tag}
        source="A saved night replayed from its events. People and reports are simulated."
      />
      <ol className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {rows.map((s) => {
          const note = noteOf(s);
          const last = lastOf(s);
          const d = displayOf(s.state);
          return (
            <li
              key={`${s.van}.${s.stop}.${s.revisit}`}
              className="flex items-start gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
              data-testid="replay-card-row"
              data-state={s.state}
            >
              <span className="mt-[3px]">
                <StateIcon state={d} />
              </span>
              <span className="type-body-sm min-w-0 flex-1">
                <span className="font-[500]">
                  <W w={stepWordsOf(s)} />
                </span>
                <span className="text-text-2">
                  {" · "}
                  <T
                    en={`Van ${s.van}, ${s.people} ${s.people === 1 ? "person" : "people"}`}
                    hi={`वैन ${s.van}, ${s.people} ${s.people === 1 ? "व्यक्ति" : "लोग"}`}
                  />
                  {s.revisit && <T en=", revisit" hi=", दोबारा" />}
                </span>
                {(s.shelter || note) && (
                  <span className="type-caption block text-text-3">
                    {note ? <W w={note} /> : s.shelter?.name}
                  </span>
                )}
              </span>
              <span className="type-mono text-text-3">
                {last ? mmss(new Date(last).getTime() - start) : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex h-11 shrink-0 items-center gap-3 border-t border-line px-4">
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
          className="type-label inline-flex items-center gap-1.5 rounded-control text-text-2 transition-colors hover:text-text disabled:opacity-40"
        >
          <Icon name="refresh" size={16} />
          <T fixed en="Play again" hi="फिर चलाएँ" />
        </button>
      </div>
    </>
  );
}
