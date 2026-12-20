"use client";

import { useEffect, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "../icons/Icon";
import { StateIcon } from "../StateGlyph";
import { Segmented } from "../Segmented";
import { T } from "../T";
import type { Display } from "@/lib/night";
import { CountTo, Typed, type Beat } from "./Demo";
import { Spinner } from "../Buttons";

// Small working copies of the real screens, filled from a simulated night.
// Each one draws the picture for a stage of its demo: stage 0 is before the
// first click and the last stage is the finished screen.

export function Window({
  title,
  children,
  frameRef,
}: {
  title: ReactNode;
  children: ReactNode;
  frameRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div className="flex h-[min(460px,calc(100vh-290px))] min-h-[420px] flex-col overflow-hidden rounded-window bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)]">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        <span className="type-label text-text-2">{title}</span>
        <span className="type-caption ml-auto text-text-3">
          <T en="Simulated night" hi="सिम्युलेटेड रात" />
        </span>
      </div>
      <div ref={frameRef} className="relative min-h-0 flex-1 bg-bg p-5">
        {children}
      </div>
    </div>
  );
}

const panel =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";
const pressable =
  "transition-[transform,background-color,box-shadow] duration-150 data-[on=true]:scale-[0.96]";
const pop = {
  initial: { opacity: 0, y: 6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
};

// Both languages typed out, each shown only in its own language.
function TypedBoth({ en, hi, on, speed }: { en: string; hi: string; on: boolean; speed?: number }) {
  return (
    <>
      <span data-l="en">
        <Typed text={en} on={on} speed={speed} />
      </span>
      <span data-l="hi" lang="hi">
        <Typed text={hi} on={on} speed={speed} />
      </span>
    </>
  );
}

// A clock running down fast, so a long wait reads in a few seconds.
function Countdown({ from, on }: { from: number; on: boolean }) {
  const [s, setS] = useState(from);
  useEffect(() => {
    setS(from);
    if (!on || matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setS((v) => Math.max(0, v - 7)), 60);
    return () => clearInterval(id);
  }, [on, from]);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <span className="font-mono tabular-nums">
      {mm}:{ss}
    </span>
  );
}

// True once on has held for ms: the short wait a real screen shows while it saves.
function useAfter(on: boolean, ms: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(false);
    if (!on) return;
    const id = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(id);
  }, [on, ms]);
  return done;
}

function Busy({ en, hi }: { en: string; hi: string }) {
  return (
    <>
      <Spinner />
      <T fixed en={en} hi={hi} />
    </>
  );
}

function Done({ en, hi }: { en: string; hi: string }) {
  return (
    <>
      <Icon name="check" size={16} />
      <T fixed en={en} hi={hi} />
    </>
  );
}

/* Report: drop a pin, set the count, write the landmark, send. */

export const REPORT_BEATS: Beat[] = [
  { hold: 1600 },
  { target: "spot", hold: 500 },
  { target: "plus", hold: 450 },
  { target: "note", hold: 1300 },
  { target: "send", hold: 2800 },
];

// The city, drawn three times wider than the frame so the map can open
// zoomed out and pinch in to the street.
const BLOCKS: [number, number, number, number][] = [];
for (let r = 0; r < 14; r++)
  for (let c = 0; c < 27; c++)
    if ((r * 7 + c * 3) % 11 !== 0)
      BLOCKS.push([8 + c * 62 + (r % 2) * 10, 8 + r * 47, 48 - ((r + c) % 3) * 6, 34]);

const MAP_EASE = [0.65, 0, 0.35, 1] as const;

function MiniMap({ zoomed, pinned }: { zoomed: boolean; pinned: boolean }) {
  return (
    <>
      <motion.div
        className="absolute -inset-full"
        initial={false}
        animate={{
          scale: zoomed ? 1 : 1 / 3,
          filter: zoomed ? ["blur(0px)", "blur(1.5px)", "blur(0px)"] : "blur(0px)",
        }}
        transition={{ duration: 1.2, ease: MAP_EASE }}
      >
        <svg
          viewBox="0 0 1680 660"
          preserveAspectRatio="xMidYMid slice"
          className="size-full"
          fill="none"
          aria-hidden="true"
        >
          <rect width="1680" height="660" fill="var(--surface-sunken)" />
          {BLOCKS.map(([x, y, w, h], i) => (
            <rect
              key={i}
              x={x}
              y={y}
              width={w}
              height={h}
              rx="5"
              fill="var(--surface)"
              opacity="0.75"
            />
          ))}
          <rect x="990" y="236" width="104" height="60" rx="10" fill="var(--sheltered-tint)" />
          <rect x="250" y="120" width="160" height="90" rx="14" fill="var(--sheltered-tint)" />
          <rect x="1300" y="470" width="140" height="80" rx="14" fill="var(--sheltered-tint)" />
          <path
            d="M-20 540 C 300 450 560 610 840 404 S 1300 300 1700 340"
            stroke="var(--brand-tint)"
            strokeWidth="34"
            strokeLinecap="round"
          />
          <ellipse
            cx="840"
            cy="330"
            rx="600"
            ry="262"
            stroke="var(--line-strong)"
            strokeWidth="14"
          />
          <ellipse cx="840" cy="330" rx="600" ry="262" stroke="var(--surface)" strokeWidth="9" />
          <path d="M-20 290 L 1700 316" stroke="var(--line-strong)" strokeWidth="13" />
          <path d="M-20 290 L 1700 316" stroke="var(--surface)" strokeWidth="9" />
          <path d="M796 -20 L 830 680" stroke="var(--line-strong)" strokeWidth="13" />
          <path d="M796 -20 L 830 680" stroke="var(--surface)" strokeWidth="9" />
          <path
            d="M952 -20 L 920 680"
            stroke="var(--brand)"
            strokeOpacity="0.35"
            strokeWidth="2.5"
            strokeDasharray="7 6"
          />
        </svg>
      </motion.div>
      <motion.span
        className="type-mono absolute top-2.5 left-3 text-[10px] tracking-[0.04em] text-text-3"
        initial={false}
        animate={{ opacity: zoomed ? 1 : 0 }}
        transition={{ duration: 0.3, delay: zoomed ? 0.9 : 0 }}
      >
        Kashmere Gate
      </motion.span>
      <motion.span
        className="type-mono absolute top-2.5 left-3 text-[10px] tracking-[0.04em] text-text-3"
        initial={false}
        animate={{ opacity: zoomed ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      >
        Delhi
      </motion.span>
      {/* Map controls, like the real map. */}
      <span className="absolute top-2.5 right-2.5 flex flex-col overflow-hidden rounded-control bg-surface text-text-2 shadow-[0_0_0_1px_var(--line),0_2px_6px_-2px_rgba(13,19,24,0.12)]">
        <span className="grid size-7 place-items-center border-b border-line">
          <Icon name="plus" size={16} />
        </span>
        <span className="grid size-7 place-items-center">
          <Icon name="minus" size={16} />
        </span>
      </span>
      {/* Two fingers spreading apart: the pinch that zooms in. */}
      <AnimatePresence>
        {zoomed && !pinned && (
          <>
            {[-1, 1].map((d) => (
              <motion.span
                key={d}
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -mt-4 -ml-4 size-8 rounded-full bg-primary/10 shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--primary)_35%,transparent)] backdrop-blur-[1px]"
                initial={{ x: d * 10, y: -d * 6, opacity: 0, scale: 0.8 }}
                animate={{ x: d * 80, y: -d * 44, opacity: [0, 1, 1, 0], scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: MAP_EASE }}
              />
            ))}
          </>
        )}
      </AnimatePresence>
      <span
        data-c="spot"
        aria-hidden="true"
        className="absolute top-[46%] left-[55%] size-4 -translate-x-1/2 -translate-y-1/2"
      />
      <AnimatePresence>
        {pinned && (
          <>
            {/* The area the public sees: the spot rounded to 2 decimals. */}
            <motion.span
              key="area"
              aria-hidden="true"
              className="absolute top-[42%] left-[52%] size-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand/40 bg-brand/[0.05]"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.span
              key="ring"
              aria-hidden="true"
              className="absolute top-[46%] left-[55%] -mt-1.5 -ml-1.5 size-3 rounded-full bg-brand/30"
              initial={{ scale: 1, opacity: 0.7 }}
              animate={{ scale: 3.4, opacity: 0 }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.span
              key="pin"
              className="absolute top-[46%] left-[55%] -mt-6 -ml-3 text-brand drop-shadow-[0_4px_6px_rgba(13,19,24,0.25)]"
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
            >
              <Icon name="pin" size={24} />
            </motion.span>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export function ReportMock({ stage }: { stage: number }) {
  const sending = stage >= 5;
  const sent = useAfter(sending, 700);
  return (
    <div className="flex h-full flex-col gap-4">
      <div data-c="map" className={`relative min-h-0 flex-1 overflow-hidden ${panel}`}>
        <MiniMap zoomed={stage >= 1} pinned={stage >= 2} />
        <span className="type-caption absolute bottom-2.5 left-2.5 inline-flex h-7 items-center gap-1.5 rounded-control bg-surface px-2 text-text-2 shadow-[0_0_0_1px_var(--line),0_2px_6px_-2px_rgba(13,19,24,0.12)]">
          <Icon name="locate" size={16} />
          <T en="Use my location" hi="मेरी जगह लें" />
        </span>
        <span className="type-caption absolute right-2.5 bottom-2.5 inline-flex h-7 items-center gap-1.5 rounded-control bg-surface px-2 text-text-2 shadow-[0_0_0_1px_var(--line),0_2px_6px_-2px_rgba(13,19,24,0.12)]">
          <Icon name="pin-rounded" size={16} />
          <span className="font-mono tabular-nums">{stage >= 2 ? "28.67, 77.23" : "--"}</span>
        </span>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3">
        <span className="type-label">
          <T en="People" hi="लोग" />
        </span>
        <span className="ml-auto inline-flex h-9 items-stretch overflow-hidden rounded-control bg-surface shadow-[0_0_0_1px_var(--line)]">
          <span className="grid w-9 place-items-center text-text-3">
            <Icon name="minus" size={16} />
          </span>
          <span className="type-heading grid w-12 place-items-center overflow-hidden border-x border-line tabular-nums">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={stage >= 3 ? 2 : 1}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {stage >= 3 ? 2 : 1}
              </motion.span>
            </AnimatePresence>
          </span>
          <span data-c="plus" className="grid w-9 place-items-center text-text-2">
            <Icon name="plus" size={16} />
          </span>
        </span>
        <span className="type-label">
          <T en="Landmark" hi="निशानी" />
        </span>
        <span
          data-c="note"
          className={`type-body-sm flex h-9 items-center gap-2 rounded-control bg-surface px-3 transition-shadow duration-200 ${
            stage === 4
              ? "shadow-[0_0_0_1px_var(--brand),0_0_0_4px_var(--brand-tint)]"
              : "shadow-[0_0_0_1px_var(--line)]"
          }`}
        >
          <span className="min-w-0 flex-1 truncate">
            <TypedBoth
              on={stage >= 4}
              en="under the flyover, near gate 2"
              hi="फ़्लाईओवर के नीचे, गेट 2 के पास"
            />
          </span>
          <span className="type-mono text-text-3 tabular-nums">{stage >= 4 ? 30 : 0}/80</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.span
              key="sent"
              {...pop}
              className="type-caption inline-flex items-center gap-1.5 text-sheltered"
            >
              <Icon name="gone-48h" size={16} />
              <T
                en="Saved. It deletes itself in 48 hours."
                hi="सहेजा गया। 48 घंटे में अपने आप मिट जाएगा।"
              />
            </motion.span>
          ) : (
            <motion.span
              key="public"
              {...pop}
              className="type-caption inline-flex items-center gap-1.5 text-text-2"
            >
              <Icon name="no-photo" size={16} />
              <T en="No faces, no names" hi="न चेहरे, न नाम" />
            </motion.span>
          )}
        </AnimatePresence>
        <span
          data-c="send"
          data-on={stage === 4}
          className={`type-label inline-flex h-9 items-center gap-1.5 rounded-control px-4 ${pressable} ${
            sent ? "bg-sheltered-tint text-sheltered" : "bg-primary text-on-primary"
          }`}
        >
          {sent ? (
            <Done en="Sent" hi="भेजा" />
          ) : sending ? (
            <Busy en="Sending" hi="भेज रहे हैं" />
          ) : (
            <>
              <T fixed en="Send report" hi="सूचना भेजें" />
              <Icon name="send" size={16} />
            </>
          )}
        </span>
      </div>
    </div>
  );
}

/* Plan: drive times come back, the officer approves, vans go. */

export const PLAN_BEATS: Beat[] = [
  { hold: 1100 },
  { hold: 900 },
  // Long enough for the slower van to wait at both stops and reach the bed.
  { target: "approve", hold: 5200 },
];

const PLAN = [
  {
    van: 1,
    stops: [
      { en: "Near Kashmere Gate", hi: "कश्मीरी गेट के पास", n: 2, bed: "Mori Gate", m: 6 },
      { en: "Under Lothian bridge", hi: "लोथियन पुल के नीचे", n: 1, bed: "Mori Gate", m: 9 },
    ],
  },
  {
    van: 2,
    stops: [
      { en: "Nizamuddin flyover", hi: "निज़ामुद्दीन फ़्लाईओवर", n: 3, bed: "Sarai Kale Khan", m: 7 },
    ],
  },
];

// A van's run as a line: stops along the way, the shelter at the end. Once
// the plan is approved the van drives it, waiting at each stop while the
// people there get in.
const DRIVE = 2.2;
const WAIT = 0.8;

function Route({ people, go, delay }: { people: number[]; go: boolean; delay: number }) {
  const stops = people.length;
  const at = (f: number) => `calc(12px + (100% - 24px) * ${f})`;
  const marks = people.map((_, i) => (i + 1) / (stops + 1));
  const total = DRIVE + stops * WAIT;
  // When the van reaches each stop, in seconds from the start of the drive.
  const reach = marks.map((_, i) => ((i + 1) * DRIVE) / (stops + 1) + i * WAIT);
  // Each stop shows twice in the keyframes, so the van holds there.
  const times = [0, ...reach.flatMap((t) => [t / total, (t + WAIT) / total]), 1];
  const ease = [...reach.flatMap(() => ["easeInOut", "linear"] as const), "easeInOut" as const];
  const drive = go
    ? { duration: total, delay, times, ease }
    : { duration: 0.2, ease: "easeOut" as const };
  return (
    <div className="relative mt-3 h-6" aria-hidden="true">
      <span className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-line" />
      <motion.span
        className="absolute inset-x-3 top-1/2 h-[2px] origin-left -translate-y-1/2 rounded-full bg-brand"
        initial={false}
        animate={{ scaleX: go ? [0, ...marks.flatMap((f) => [f, f]), 1] : 0 }}
        transition={drive}
      />
      {marks.map((f, i) => (
        <span key={i}>
          {/* The stop fills once its people are in the van. */}
          <span
            className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand transition-colors duration-200 ${
              go ? "bg-brand" : "bg-surface"
            }`}
            style={{
              left: at(f),
              transitionDelay: go ? `${delay + (reach[i] ?? 0) + WAIT}s` : "0s",
            }}
          />
          {/* How many get in, shown while the van waits. */}
          <motion.span
            className="type-mono absolute -top-3 -translate-x-1/2 text-[11px] leading-none text-brand tabular-nums"
            style={{ left: at(f) }}
            initial={false}
            animate={go ? { opacity: [0, 1, 1, 0], y: [4, 0, 0, -3] } : { opacity: 0, y: 4 }}
            transition={
              go
                ? { duration: WAIT + 0.2, delay: delay + (reach[i] ?? 0), times: [0, 0.2, 0.8, 1] }
                : { duration: 0.1 }
            }
          >
            +{people[i]}
          </motion.span>
        </span>
      ))}
      <span className="absolute top-1/2 right-0 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-sheltered-tint text-sheltered">
        <Icon name="bed" size={16} />
      </span>
      {/* The van rides a track the width of the line. Plain percentages and
          pixels, so the drive animates cleanly between the stops. */}
      <span className="absolute inset-x-3 inset-y-0">
        <motion.span
          className="absolute top-1/2 size-0"
          initial={false}
          animate={
            go
              ? {
                  left: ["0%", ...marks.flatMap((f) => [`${f * 100}%`, `${f * 100}%`]), "100%"],
                  x: [0, ...marks.flatMap(() => [0, 0]), -32],
                }
              : { left: "0%", x: 0 }
          }
          transition={drive}
        >
          <span className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-on-primary shadow-[0_2px_6px_-1px_rgba(13,19,24,0.3)]">
            <Icon name="van" size={16} />
          </span>
        </motion.span>
      </span>
    </div>
  );
}

export function PlanMock({ stage }: { stage: number }) {
  const approving = stage >= 3;
  const approved = useAfter(approving, 600);
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="type-heading">
          <T en="Tonight's plan" hi="आज रात की योजना" />
        </span>
        <span className="type-caption inline-flex h-6 items-center gap-1.5 rounded-full bg-surface px-2.5 text-text-2 shadow-[0_0_0_1px_var(--line)]">
          {stage === 0 ? (
            <span className="text-brand">
              <Spinner />
            </span>
          ) : (
            <span
              className={`size-1.5 rounded-full ${approved ? "bg-sheltered" : "live-dot bg-waiting"}`}
            />
          )}
          {approved ? (
            <T fixed start en="Vans running" hi="वैन चल रही हैं" />
          ) : stage >= 2 ? (
            <T fixed start en="Waiting for approval" hi="मंज़ूरी का इंतज़ार" />
          ) : (
            <T fixed start en="Working out drive times" hi="गाड़ी का समय निकाल रहे हैं" />
          )}
        </span>
      </div>
      {PLAN.map((v) => (
        <div key={v.van} className={`${panel} px-4 py-3`}>
          <p className="type-label flex items-center gap-2">
            <T en={`Van ${v.van}`} hi={`वैन ${v.van}`} />
            <span className="type-caption font-[400] text-text-3">
              {v.stops.reduce((n, s) => n + s.n, 0)} <T en="people" hi="लोग" />
            </span>
            {approved && (
              <motion.span
                {...pop}
                className="type-caption ml-auto inline-flex items-center gap-1 font-[400] text-sheltered"
              >
                <Icon name="check" size={16} />
                <T en="Crew told" hi="क्रू को बताया" />
              </motion.span>
            )}
          </p>
          <ol className="mt-2 flex flex-col gap-1.5">
            {v.stops.map((s, i) => (
              <li key={s.en} className="type-body-sm flex items-center gap-3">
                <span className="type-mono text-text-3">
                  {v.van}.{i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  <T
                    en={`${s.en}, ${s.n} ${s.n === 1 ? "person" : "people"}`}
                    hi={`${s.hi}, ${s.n} ${s.n === 1 ? "व्यक्ति" : "लोग"}`}
                  />
                </span>
                {stage >= 1 ? (
                  <motion.span
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: (v.van - 1) * 0.15 + i * 0.12 }}
                    className="type-caption text-text-2"
                  >
                    {s.bed} · {s.m} <T en="min" hi="मिनट" />
                  </motion.span>
                ) : (
                  <span className="skeleton h-3 w-24 rounded-tag" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <Route people={v.stops.map((st) => st.n)} go={approved} delay={(v.van - 1) * 0.25} />
        </div>
      ))}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="type-caption inline-flex items-center gap-1.5 text-text-2">
          <Icon name="timer" size={16} />
          {stage === 2 ? (
            <span>
              <T en="Asks again in" hi="फिर पूछेगा" /> <Countdown from={20 * 60} on />
            </span>
          ) : (
            <T en="Nothing moves until approved" hi="मंज़ूरी के बिना कुछ नहीं चलता" />
          )}
        </span>
        <span
          data-c="approve"
          data-on={stage === 2}
          className={`type-label inline-flex h-9 items-center gap-1.5 rounded-control px-4 ${pressable} ${
            approved
              ? "bg-sheltered-tint text-sheltered"
              : stage >= 2
                ? "bg-primary text-on-primary"
                : "bg-primary/40 text-on-primary"
          }`}
        >
          {approved ? (
            <Done en="Approved" hi="मंज़ूर" />
          ) : approving ? (
            <Busy en="Approving" hi="मंज़ूर हो रहा है" />
          ) : (
            <T fixed en="Approve plan" hi="योजना मंज़ूर करें" />
          )}
        </span>
      </div>
    </div>
  );
}

/* Briefing: the crew accepts, the model writes, code checks, Polly reads. */

export const BRIEFING_BEATS: Beat[] = [
  { target: "accept", hold: 300 },
  { hold: 1900 },
  { hold: 1500 },
  { target: "play", hold: 3000 },
];

// A waveform shape, fixed so the server and the browser draw the same one.
const BARS = Array.from({ length: 56 }, (_, i) =>
  Math.round(5 + 19 * Math.abs(Math.sin(i * 0.9)) * (0.55 + 0.45 * Math.sin(i * 0.21 + 1))),
);
// Every number in the briefing, checked against tonight's plan.
const CHECKS = [
  { en: "Van", hi: "वैन", v: "1" },
  { en: "Stops", hi: "स्टॉप", v: "2", bad: "3" },
  { en: "People at 1.1", hi: "1.1 पर लोग", v: "2" },
  { en: "Revisit", hi: "दोबारा", v: "02:00" },
];

// One number from the briefing, checked a beat after the one before it.
function CheckRow({
  c,
  i,
  checked,
  bad,
}: {
  c: (typeof CHECKS)[number];
  i: number;
  checked: boolean;
  bad: boolean;
}) {
  const done = useAfter(checked, 250 + i * 220);
  return (
    <div
      className={`type-caption flex h-9 items-center gap-2 rounded-control px-3 transition-colors duration-300 ${
        bad && done
          ? "bg-escalated-tint text-escalated"
          : done
            ? "bg-sheltered-tint text-sheltered"
            : "bg-surface-sunken text-text-3"
      }`}
    >
      {checked && !done ? <Spinner /> : <Icon name={bad && done ? "close" : "check"} size={16} />}
      <span className="min-w-0 flex-1 truncate font-[500]">
        <T en={c.en} hi={c.hi} />
      </span>
      <span className="font-mono tabular-nums">
        {!done ? `${c.v}` : bad ? `${c.bad} ≠ ${c.v}` : `${c.v} = ${c.v}`}
      </span>
    </div>
  );
}

export function BriefingMock({ stage }: { stage: number }) {
  const [view, setView] = useState<"passed" | "caught">("passed");
  const caught = view === "caught";
  const checked = stage >= 3;
  const wrote = useAfter(stage >= 1, 900);
  const buffered = useAfter(stage >= 4, 450);
  const playing = buffered && !caught;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex h-8 items-center justify-between gap-3">
        <span className="type-heading">
          <T en="Briefing, Van 1" hi="ब्रीफ़िंग, वैन 1" />
        </span>
        {checked ? (
          <Segmented
            size="sm"
            label="Briefing check"
            value={view}
            onChange={setView}
            items={[
              { id: "passed", label: <T fixed en="Passed" hi="पास" /> },
              { id: "caught", label: <T fixed en="Caught" hi="पकड़ा" /> },
            ]}
          />
        ) : (
          <span
            data-c="accept"
            data-on={stage === 0}
            className={`type-label inline-flex h-8 items-center gap-1.5 rounded-control px-3 ${pressable} ${
              stage >= 1 ? "bg-sheltered-tint text-sheltered" : "bg-primary text-on-primary"
            }`}
          >
            {stage >= 1 ? (
              <Done en="Run accepted" hi="रन मंज़ूर" />
            ) : (
              <T fixed en="Accept run" hi="रन मंज़ूर करें" />
            )}
          </span>
        )}
      </div>

      {/* The voice note the crew hears. */}
      <div className={`${panel} flex items-center gap-3 px-3 py-2.5`}>
        <span
          data-c="play"
          className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
            checked && !caught ? "bg-primary text-on-primary" : "bg-surface-sunken text-text-3"
          }`}
        >
          {stage >= 4 && !buffered && !caught ? (
            <Spinner />
          ) : (
            <Icon name={playing ? "pause" : "play"} size={16} />
          )}
        </span>
        <span
          className="flex h-8 min-w-0 flex-1 items-center justify-between overflow-hidden"
          aria-hidden="true"
        >
          {BARS.map((h, i) => (
            <motion.span
              key={i}
              className={`w-[2.5px] shrink-0 rounded-full transition-colors duration-150 ${
                playing ? "bg-brand" : checked && !caught ? "bg-line-strong" : "bg-line"
              }`}
              style={{ transitionDelay: playing ? `${i * 45}ms` : "0ms" }}
              initial={false}
              animate={{ height: h }}
            />
          ))}
        </span>
        <span className="type-mono shrink-0 text-text-3 tabular-nums">
          {playing ? "0:04" : "0:00"} / 0:38
        </span>
      </div>

      {/* What Nova Micro wrote. */}
      <div className={`${panel} min-h-[92px] px-4 py-3`}>
        <p className="type-caption flex items-center gap-1.5 text-text-3">
          {stage >= 1 && !wrote ? <Spinner /> : <Icon name="briefing" size={16} />}
          {stage >= 1 && !wrote ? (
            <T en="Nova Micro is writing" hi="Nova Micro लिख रहा है" />
          ) : (
            <T en="Written by Nova Micro" hi="Nova Micro ने लिखा" />
          )}
        </p>
        <div className="mt-1.5">
          {stage === 0 && (
            <p className="type-body-sm text-text-3">
              <T
                en="The briefing is written once the crew accepts the run."
                hi="क्रू के रन मंज़ूर करते ही ब्रीफ़िंग लिखी जाती है।"
              />
            </p>
          )}
          {stage >= 1 && !wrote && !caught && (
            <div className="flex flex-col gap-2 pt-1" aria-hidden="true">
              <span className="skeleton h-3 w-[92%] rounded-tag" />
              <span className="skeleton h-3 w-[78%] rounded-tag" />
              <span className="skeleton h-3 w-[55%] rounded-tag" />
            </div>
          )}
          {wrote && !caught && (
            <p className="type-body-sm">
              <TypedBoth
                on
                speed={12}
                en="Van 1, 2 stops tonight. First stop near Kashmere Gate, 2 people, bed at Mori Gate. Severe night, revisit at 02:00."
                hi="वैन 1, आज रात 2 स्टॉप। पहला स्टॉप कश्मीरी गेट के पास, 2 लोग, बिस्तर मोरी गेट में। कड़ी ठंड, रात 02:00 बजे दोबारा जाना है।"
              />
            </p>
          )}
          {caught && (
            <motion.p {...pop} className="type-body-sm text-text-2">
              <span data-l="en">
                Van 1, <s className="text-escalated decoration-2">3</s> stops tonight. First stop
                near Kashmere Gate, 2 people...
              </span>
              <span data-l="hi" lang="hi">
                वैन 1, आज रात <s className="text-escalated decoration-2">3</s> स्टॉप। पहला स्टॉप कश्मीरी
                गेट के पास, 2 लोग...
              </span>
            </motion.p>
          )}
        </div>
      </div>

      {/* check.ts: each number against the plan. */}
      <div className="mt-auto">
        <div className="flex items-center justify-between">
          <span className="type-mono text-text-3">check.ts</span>
          <span
            className={`type-caption ${caught ? "text-escalated" : checked ? "text-sheltered" : "text-text-3"}`}
          >
            {caught ? (
              <T en="Template played instead" hi="उसकी जगह टेम्पलेट चला" />
            ) : checked ? (
              <T en="Every number matches the plan" hi="हर संख्या योजना से मिली" />
            ) : (
              <T en="Not checked yet" hi="अभी नहीं जाँचा" />
            )}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {CHECKS.map((c, i) => (
            <CheckRow key={c.en} c={c} i={i} checked={checked} bad={caught && !!c.bad} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* Bed given: the van arrives, the clock runs, the caretaker taps. */

export const BED_BEATS: Beat[] = [{ hold: 1500 }, { target: "bed", hold: 3000 }];

type Row = [Display, string, string, string];
const EARLIER: Row[] = [
  ["sheltered", "Bed given, 1 person", "बिस्तर दिया, 1 व्यक्ति", "+0:52"],
  ["escalated", "No answer in 45 min, rerouted", "45 मिनट जवाब नहीं, आगे भेजा", "+1:44"],
];
const NOW: Row = ["sheltered", "Bed given, 2 people", "बिस्तर दिया, 2 लोग", "+1:52"];
const FREE = 12;

export function CaretakerMock({ stage }: { stage: number }) {
  const saving = stage >= 2;
  const given = useAfter(saving, 550);
  const rows = given ? [NOW, ...EARLIER] : EARLIER;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="type-heading">Mori Gate</span>
        <span className="type-caption text-text-2">
          <T en="Free beds" hi="खाली बिस्तर" />{" "}
          <span className="type-heading text-text tabular-nums">
            <CountTo value={FREE - 2} from={FREE} on={given} />
          </span>
        </span>
      </div>
      {/* Tonight's free beds. Two fill when the caretaker confirms. */}
      <div className="grid grid-cols-12 gap-1.5" aria-hidden="true">
        {Array.from({ length: FREE }, (_, i) => {
          const taken = given && i < 2;
          return (
            <motion.span
              key={i}
              initial={false}
              animate={{ scale: taken ? [1, 1.12, 1] : 1 }}
              transition={{ duration: 0.35, delay: taken ? 0.15 + i * 0.12 : 0 }}
              className={`grid h-7 place-items-center rounded-[7px] transition-colors duration-300 ${
                taken
                  ? "bg-sheltered text-on-state"
                  : "bg-surface text-text-3 shadow-[0_0_0_1px_var(--line)]"
              }`}
              style={{ transitionDelay: taken ? `${150 + i * 120}ms` : "0ms" }}
            >
              <Icon name="bed" size={16} />
            </motion.span>
          );
        })}
      </div>
      <div
        className={`${panel} p-4 transition-shadow duration-300 ${
          given ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--sheltered)_45%,transparent)]" : ""
        }`}
      >
        <div className="flex items-start gap-3">
          <StateIcon state={given ? "sheltered" : "waiting"} size={20} />
          <div className="min-w-0 flex-1">
            <p className="type-heading">
              {given ? (
                <T en="Sheltered, 2 people" hi="आश्रय में, 2 लोग" />
              ) : (
                <T en="2 people from Van 1" hi="वैन 1 से 2 लोग" />
              )}
            </p>
            <p className="type-caption text-text-2">
              {given ? (
                <T
                  en="Counted now, because the caretaker confirmed."
                  hi="अब गिने गए, क्योंकि देखभालकर्ता ने पुष्टि की।"
                />
              ) : stage >= 1 ? (
                <>
                  <T
                    en="Picked up, not counted yet. Reroutes in"
                    hi="गाड़ी में, अभी नहीं गिने। आगे भेजने में"
                  />{" "}
                  <Countdown from={45 * 60} on />
                </>
              ) : (
                <T en="Van on the way, 6 min" hi="वैन रास्ते में, 6 मिनट" />
              )}
            </p>
          </div>
        </div>
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <span
            data-c="bed"
            data-on={stage === 1}
            className={`type-label flex h-10 items-center justify-center gap-1.5 rounded-control ${pressable} ${
              given
                ? "bg-sheltered-tint text-sheltered"
                : stage >= 1
                  ? "bg-primary text-on-primary"
                  : "bg-primary/40 text-on-primary"
            }`}
          >
            {given ? (
              <Done en="Bed given" hi="बिस्तर दिया" />
            ) : saving ? (
              <Busy en="Saving" hi="सहेज रहे हैं" />
            ) : (
              <T fixed en="Bed given" hi="बिस्तर दिया" />
            )}
          </span>
          <span className="type-label flex h-10 items-center justify-center rounded-control bg-surface text-text shadow-[0_0_0_1px_var(--line)]">
            <T fixed en="Not arrived" hi="नहीं पहुँचे" />
          </span>
        </div>
      </div>
      <ol className={`${panel} min-h-0 flex-1 overflow-hidden px-4`}>
        <AnimatePresence initial={false}>
          {rows.map(([st, en, hi, at]) => (
            <motion.li
              key={en}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="type-body-sm flex items-center gap-3 overflow-hidden border-b border-line py-2.5 last:border-b-0"
            >
              <StateIcon state={st} />
              <span className="min-w-0 flex-1 truncate">
                <T en={en} hi={hi} />
              </span>
              <span className="type-mono text-text-3">{at}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}

/* Tally: the 02:00 revisit, the 04:00 count, medical kept apart. */

export const TALLY_BEATS: Beat[] = [
  { hold: 1200 },
  { hold: 1300 },
  { target: "medical", hold: 3000 },
];

// The 7 people found tonight, by what happened to them.
const PEOPLE: [Display, string, string, number][] = [
  ["sheltered", "Slept in a shelter bed", "शेल्टर के बिस्तर पर सोए", 2],
  ["refused", "Said no, blanket given", "मना किया, कंबल दिया", 2],
  ["medical", "Medical handoff", "मेडिकल हैंडऑफ़", 3],
];
const FOUND = 7;
const BAR_TONE: Record<string, string> = {
  sheltered: "bg-sheltered",
  refused: "bg-refused",
  medical: "bg-escalated",
};

export function TallyMock({ stage }: { stage: number }) {
  const counting = stage >= 2;
  const counted = useAfter(counting, 700);
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="type-heading">
          <T en="Morning count" hi="सुबह की गिनती" />
        </span>
        <span className="type-mono text-text-3">{counting ? "04:00" : "02:00"}</span>
      </div>
      {/* The night from 22:00 to 04:00, with the revisit marked. */}
      <div className={`${panel} px-4 py-3`}>
        <div className="relative h-5" aria-hidden="true">
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-line" />
          <motion.span
            className="absolute inset-x-0 top-1/2 h-[2px] origin-left -translate-y-1/2 rounded-full bg-brand"
            initial={false}
            animate={{ scaleX: counting ? 1 : 4 / 6 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
          <span className="absolute top-1/2 left-[66.6%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand bg-surface" />
          <motion.span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_0_4px_var(--brand-tint)]"
            initial={false}
            animate={{ left: counting ? "100%" : "66.6%" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="type-mono mt-1 flex justify-between text-[11px] text-text-3">
          <span>22:00</span>
          <span className="pl-[33%]">02:00</span>
          <span>04:00</span>
        </div>
        <p className="type-body-sm mt-2 flex items-center gap-2">
          <StateIcon state={stage >= 1 ? "refused" : "waiting"} />
          {stage >= 1 ? (
            <T
              en="Revisit 2.1: said no again, blanket given"
              hi="2.1 पर दोबारा: फिर मना किया, कंबल दिया"
            />
          ) : (
            <T en="Revisit 2.1, van on the way" hi="2.1 पर दोबारा, वैन रास्ते में" />
          )}
        </p>
      </div>
      {/* Everyone found: one bar, then one plain row for each outcome. */}
      <div className={`${panel} px-4 pt-3.5 pb-1.5`}>
        <div className="flex items-baseline justify-between gap-3">
          <p className="flex items-baseline gap-2">
            <span className="num-lg">
              <CountTo value={FOUND} on={counted} />
            </span>
            <span className="type-body-sm text-text-2">
              <T en="people found tonight" hi="लोग आज रात मिले" />
            </span>
          </p>
          {counting && !counted && (
            <span className="type-caption inline-flex items-center gap-1.5 text-text-3">
              <Spinner />
              <T en="Counting the night" hi="रात गिन रहे हैं" />
            </span>
          )}
        </div>
        <div className="mt-3 flex h-3 gap-1 overflow-hidden rounded-full bg-surface-sunken shadow-[inset_0_1px_2px_rgba(16,42,68,0.1)]">
          {PEOPLE.map(([st, , , v], i) => (
            <motion.span
              key={st}
              className={`h-full rounded-full ${BAR_TONE[st]} ${st === "medical" ? "bar-hatch" : ""}`}
              initial={false}
              animate={{ width: counted ? `${(v / FOUND) * 100}%` : "0%" }}
              transition={{
                duration: 0.6,
                delay: counted ? i * 0.15 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          ))}
        </div>
        <ul className="mt-2">
          {PEOPLE.map(([st, en, hi, v]) => {
            const med = st === "medical";
            const lit = med && stage >= 3;
            return (
              <li
                key={en}
                data-c={med ? "medical" : undefined}
                className="flex items-center gap-3 border-b border-line py-2 last:border-b-0"
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rounded-[3px] ${BAR_TONE[st]} ${med ? "bar-hatch" : ""}`}
                />
                <span className="type-body-sm min-w-0 flex-1 truncate">
                  <T en={en} hi={hi} />
                </span>
                <AnimatePresence>
                  {lit && (
                    <motion.span
                      {...pop}
                      className="type-caption rounded-tag bg-[color-mix(in_srgb,var(--escalated)_14%,transparent)] px-1.5 py-0.5 text-escalated"
                    >
                      <T en="Not counted as sheltered" hi="आश्रय में नहीं गिना" />
                    </motion.span>
                  )}
                </AnimatePresence>
                <span className="type-label w-5 text-right tabular-nums">
                  {counting && !counted ? (
                    <span className="skeleton inline-block h-4 w-4 rounded-tag align-middle" />
                  ) : (
                    <CountTo value={v} on={counted} />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
