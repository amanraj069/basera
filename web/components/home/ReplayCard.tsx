"use client";

import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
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

const TICK_MS = 100;
// A night plays through in about 14 seconds, then rests before it starts again.
const TARGET_MS = 14_000;
const REST_MS = 3_500;

// The stops at the current moment, shared with the map beside the card.
const LiveCtx = createContext<{ stops: Stop[]; set: (s: Stop[]) => void }>({
  stops: [],
  set: () => {},
});

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [stops, set] = useState<Stop[]>([]);
  const value = useMemo(() => ({ stops, set }), [stops]);
  return <LiveCtx.Provider value={value}>{children}</LiveCtx.Provider>;
}

// Delhi's outline box, used to place a stop on the 560 by 596 map.
const X0 = 10.1;
const Y0 = 8;
const LNG0 = 76.8389;
const LAT1 = 28.8835;
const PX_PER_LNG = 1061;
const PX_PER_LAT = 1210;

// A pin for each stop, in the colour of its state, as the night plays.
export function LiveMarkers() {
  const { stops } = useContext(LiveCtx);
  return (
    <svg
      viewBox="0 0 560 596"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      {stops.map((s, i) => {
        const x = X0 + (s.lng - LNG0) * PX_PER_LNG;
        const y = Y0 + (LAT1 - s.lat) * PX_PER_LAT;
        const c = `var(--${glyphColour(displayOf(s.state))})`;
        return (
          <g key={`${s.van}.${s.stop}.${s.revisit}`} transform={`translate(${x} ${y})`}>
            {i === 0 && <circle r={15} fill={c} fillOpacity={0.2} className="live-ring" />}
            <circle r={8} fill={c} stroke="var(--surface)" strokeWidth={2} />
            <text
              textAnchor="middle"
              dy="0.35em"
              fontSize={9}
              fontWeight={600}
              fill="var(--surface)"
              className="font-sans"
            >
              {s.van}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// When a stop last changed.
const lastAt = (s: Stop) => new Date(s.history?.[s.history.length - 1]?.at ?? 0).getTime();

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

// Of the latest saved nights, the one with the most going on, so the card
// shows a full night and not a quiet one.
async function pickRichest(): Promise<Replay | null> {
  const { replays } = await getJson<{ replays: SavedReplay[] }>("/replays");
  const nights = await Promise.all(
    (replays ?? [])
      .slice(0, 5)
      .map((r) =>
        getJson<Replay>(`/replay/${r.night}?run=${encodeURIComponent(r.runId)}`).catch(() => null),
      ),
  );
  let best: Replay | null = null;
  for (const n of nights)
    if (n && (!best || (n.events?.length ?? 0) > (best.events?.length ?? 0))) best = n;
  return best;
}

// The richest recent saved night, played back in the browser from its real events.
// It floats over the shelter map as a stack of islands: the clock, the stops
// and the count.
export function ReplayCard() {
  const box = useRef<HTMLElement>(null);
  const { data: replay, error } = useSWR<Replay | null>("/replays/richest", pickRichest);
  const empty = replay === null;

  return (
    <section
      ref={box}
      aria-labelledby="replay-card-title"
      className={`${ISLAND} relative z-10 m-3 flex min-w-0 flex-col p-5 md:absolute md:inset-y-5 md:left-5 md:m-0 md:w-[calc(59%-20px)] md:p-6`}
      data-testid="replay-card"
    >
      {error ? (
        <Message>
          <T
            en="The saved night did not load. The full replay page tries again."
            hi="सेव की गई रात लोड नहीं हुई। पूरे रीप्ले पेज पर फिर कोशिश होती है।"
          />
        </Message>
      ) : empty ? (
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
        <Playback replay={replay} box={box} />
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

function Playback({ replay, box }: { replay: Replay; box: RefObject<HTMLElement | null> }) {
  const times = useMemo(
    () => replay.events.map((e) => new Date(e.at).getTime()).sort((a, b) => a - b),
    [replay],
  );
  const start = times[0] ?? 0;
  const length = (times[times.length - 1] ?? start) - start;
  const [offset, setOffset] = useState(0);
  const { set } = useContext(LiveCtx);

  // The night plays while the card is on screen and the tab is open. It rests
  // after the end and starts again.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [box]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOffset(length);
      return;
    }
    if (!seen) return;
    const step = (length / TARGET_MS) * TICK_MS;
    let rest = 0;
    const id = setInterval(() => {
      if (document.hidden) return;
      setOffset((o) => {
        if (o >= length) {
          rest += TICK_MS;
          return rest >= REST_MS ? ((rest = 0), 0) : o;
        }
        return Math.min(length, o + step);
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [length, seen]);

  const at = new Date(start + offset).toISOString();
  const stops = useMemo(
    () => stopsAt(replay.stops, at).sort((a, b) => lastAt(b) - lastAt(a)),
    [replay, at],
  );
  useEffect(() => {
    set(stops);
    return () => set([]);
  }, [stops, set]);
  const inside = stops.filter((s) => s.state === "sheltered").reduce((n, s) => n + s.people, 0);
  const medical = stops.filter((s) => s.state === "medical").reduce((n, s) => n + s.people, 0);
  const replayHref = `/night?date=${replay.night}&run=${encodeURIComponent(replay.runId)}`;

  return (
    <>
      <Head
        clock={mmss(offset)}
        extra={
          <>
            <span>
              <T en="Saved night, played back live" hi="सेव की गई रात, सीधा चलती हुई" />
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
      <div aria-hidden="true" className="mt-4 h-1 overflow-hidden rounded-full bg-surface-sunken">
        <div
          className="h-full rounded-full bg-brand/70"
          style={{ width: `${length ? (offset / length) * 100 : 0}%` }}
        />
      </div>
      <ol
        className="-mx-2.5 mt-4 flex min-h-0 flex-1 flex-col gap-1 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_88%,transparent)] max-md:max-h-[360px]"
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
        <p
          className="mr-auto flex items-center gap-5"
          data-testid="replay-card-tally"
          aria-label={`${inside} people inside. Medical handoff ${medical}, not counted as sheltered.`}
        >
          <span>
            <span className="type-heading tabular-nums text-sheltered">{inside}</span>{" "}
            <span className="type-caption text-text-2">
              <T en="inside" hi="अंदर" />
            </span>
          </span>
          <span>
            <span className="type-heading tabular-nums text-escalated">{medical}</span>{" "}
            <span className="type-caption text-text-2">
              <T en="medical handoff, not counted" hi="मेडिकल मदद, गिने नहीं गए" />
            </span>
          </span>
        </p>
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
