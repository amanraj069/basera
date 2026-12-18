"use client";

import { useEffect, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "../icons/Icon";
import { StateIcon } from "../StateGlyph";
import { Segmented } from "../Segmented";
import { T } from "../T";
import type { Display } from "@/lib/night";
import { CountTo, Typed, type Beat } from "./Demo";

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
    <div className="flex h-[min(460px,calc(100svh-250px))] min-h-[420px] flex-col overflow-hidden rounded-window bg-surface shadow-[0_0_0_1px_var(--line),0_30px_60px_-30px_rgba(13,19,24,0.25),0_12px_24px_-16px_rgba(13,19,24,0.12)]">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line px-4">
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

const panel = "rounded-panel bg-surface shadow-[0_0_0_1px_var(--line)]";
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
    if (!on) return;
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
  { target: "map", hold: 500 },
  { target: "plus", hold: 450 },
  { target: "note", hold: 1300 },
  { target: "send", hold: 2600 },
];

export function ReportMock({ stage }: { stage: number }) {
  const sent = stage >= 4;
  return (
    <div className="flex h-full flex-col gap-4">
      <div
        data-c="map"
        className={`relative min-h-0 flex-1 overflow-hidden ${panel} bg-surface-sunken`}
      >
        <svg
          viewBox="0 0 560 220"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
          fill="none"
          aria-hidden="true"
        >
          <path d="M-10 150 C 140 120 260 190 570 96" stroke="var(--brand-tint)" strokeWidth="22" />
          <path d="M-10 58 L 570 84" stroke="var(--line-strong)" strokeWidth="7" />
          <path d="M210 -10 L 262 230" stroke="var(--line-strong)" strokeWidth="7" />
          <path d="M400 -10 L 372 230" stroke="var(--line)" strokeWidth="4" />
          <path d="M-10 196 L 570 182" stroke="var(--line)" strokeWidth="4" />
        </svg>
        <AnimatePresence>
          {stage >= 1 && (
            <motion.span
              key="pin"
              className="absolute top-[38%] left-[55%] -ml-3 text-brand"
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
            >
              <Icon name="pin" size={24} />
            </motion.span>
          )}
        </AnimatePresence>
        <span className="type-caption absolute bottom-2.5 left-2.5 inline-flex h-7 items-center gap-1.5 rounded-control bg-surface px-2 text-text-2 shadow-[0_0_0_1px_var(--line)]">
          <Icon name="locate" size={16} />
          <T en="Use my location" hi="मेरी जगह लें" />
        </span>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3">
        <span className="type-label">
          <T en="People" hi="लोग" />
        </span>
        <span className="ml-auto inline-flex h-9 items-stretch overflow-hidden rounded-control bg-surface shadow-[0_0_0_1px_var(--line)]">
          <span className="grid w-9 place-items-center text-text-2">
            <Icon name="minus" size={16} />
          </span>
          <span className="type-heading grid w-12 place-items-center overflow-hidden border-x border-line tabular-nums">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={stage >= 2 ? 2 : 1}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {stage >= 2 ? 2 : 1}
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
            stage === 3
              ? "shadow-[0_0_0_1px_var(--brand),0_0_0_4px_var(--brand-tint)]"
              : "shadow-[0_0_0_1px_var(--line)]"
          }`}
        >
          <span className="min-w-0 flex-1 truncate">
            <TypedBoth
              on={stage >= 3}
              en="under the flyover, near gate 2"
              hi="फ़्लाईओवर के नीचे, गेट 2 के पास"
            />
          </span>
          <span className="type-mono text-text-3 tabular-nums">{stage >= 3 ? 30 : 0}/80</span>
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
              <Icon name="pin-rounded" size={16} />
              <T en="Shown to the public as" hi="सबको ऐसे दिखेगा:" />
              <span className="font-mono">{stage >= 1 ? "28.67, 77.23" : "--"}</span>
            </motion.span>
          )}
        </AnimatePresence>
        <span
          data-c="send"
          data-on={stage === 3}
          className={`type-label inline-flex h-9 items-center gap-1.5 rounded-control px-4 ${pressable} ${
            sent ? "bg-sheltered-tint text-sheltered" : "bg-primary text-on-primary"
          }`}
        >
          {sent ? <Done en="Sent" hi="भेजा" /> : <T fixed en="Send report" hi="सूचना भेजें" />}
        </span>
      </div>
    </div>
  );
}

/* Plan: drive times come back, the officer approves, vans go. */

export const PLAN_BEATS: Beat[] = [
  { hold: 1100 },
  { hold: 900 },
  { target: "approve", hold: 2600 },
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

export function PlanMock({ stage }: { stage: number }) {
  const approved = stage >= 3;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="type-heading">
          <T en="Tonight's plan" hi="आज रात की योजना" />
        </span>
        <span className="type-caption inline-flex h-6 items-center gap-1.5 rounded-full bg-surface px-2.5 text-text-2 shadow-[0_0_0_1px_var(--line)]">
          <span
            className={`size-1.5 rounded-full ${
              approved ? "bg-sheltered" : stage >= 2 ? "live-dot bg-waiting" : "bg-brand"
            }`}
          />
          {approved ? (
            <T fixed en="Vans running" hi="वैन चल रही हैं" />
          ) : stage >= 2 ? (
            <T fixed en="Waiting for approval" hi="मंज़ूरी का इंतज़ार" />
          ) : (
            <T fixed en="Working out drive times" hi="गाड़ी का समय निकाल रहे हैं" />
          )}
        </span>
      </div>
      {PLAN.map((v) => (
        <div key={v.van} className={`${panel} p-4`}>
          <p className="type-label flex items-center gap-2">
            <Icon name="van" size={16} className="text-text-2" />
            <T en={`Van ${v.van}`} hi={`वैन ${v.van}`} />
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
          <ol className="mt-2.5 flex flex-col gap-2">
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
  { hold: 1300 },
  { target: "play", hold: 2800 },
];

const BARS = [6, 10, 16, 9, 20, 26, 14, 22, 30, 18, 12, 24, 28, 16, 10, 20, 26, 12, 8, 18, 24, 14];
const CHECKS = [
  { en: "Van", hi: "वैन" },
  { en: "Stops", hi: "स्टॉप" },
  { en: "People", hi: "लोग" },
  { en: "Revisit", hi: "दोबारा" },
];

export function BriefingMock({ stage }: { stage: number }) {
  const [view, setView] = useState<"passed" | "caught">("passed");
  const caught = view === "caught";
  const playing = stage >= 4 && !caught;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex h-8 items-center justify-between gap-3">
        <span className="type-heading">
          <T en="Briefing, Van 1" hi="ब्रीफ़िंग, वैन 1" />
        </span>
        {stage >= 3 ? (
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
      <div className={`${panel} flex flex-1 flex-col p-4`}>
        <div className="flex items-center gap-3">
          <span
            data-c="play"
            className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${
              stage >= 3 ? "bg-primary text-on-primary" : "bg-surface-sunken text-text-3"
            }`}
          >
            <Icon name={playing ? "pause" : "play"} size={16} />
          </span>
          <span
            className="flex h-8 flex-1 items-center gap-[3px] overflow-hidden"
            aria-hidden="true"
          >
            {BARS.map((h, i) => (
              <motion.span
                key={i}
                className={`w-[3px] shrink-0 rounded-full transition-colors duration-300 ${
                  playing ? "bg-brand" : "bg-line-strong"
                }`}
                style={{ transitionDelay: playing ? `${i * 50}ms` : "0ms" }}
                initial={false}
                animate={{ height: playing ? [h, h * 0.45, h] : h }}
                transition={
                  playing ? { duration: 0.7, repeat: Infinity, delay: i * 0.04 } : { duration: 0.2 }
                }
              />
            ))}
          </span>
          <span className="type-mono text-text-3">{playing ? "0:04" : "0:38"}</span>
        </div>
        <div className="mt-4 min-h-[96px]">
          {stage === 0 && (
            <p className="type-body-sm text-text-3">
              <T
                en="The briefing is written once the crew accepts the run."
                hi="क्रू के रन मंज़ूर करते ही ब्रीफ़िंग लिखी जाती है।"
              />
            </p>
          )}
          {stage >= 1 && !caught && (
            <p className="type-body-sm">
              <TypedBoth
                on
                speed={12}
                en="Van 1, 3 stops tonight. First stop near Kashmere Gate, 2 people, bed at Mori Gate. Severe night, revisit at 02:00."
                hi="वैन 1, आज रात 3 स्टॉप। पहला स्टॉप कश्मीरी गेट के पास, 2 लोग, बिस्तर मोरी गेट में। कड़ी ठंड, रात 02:00 बजे दोबारा जाना है।"
              />
            </p>
          )}
          {caught && (
            <motion.div {...pop} className="flex flex-col gap-2.5">
              <p className="type-body-sm text-text-2">
                <span data-l="en">
                  Van 1, <s className="text-escalated decoration-2">4</s> stops tonight. First stop
                  near Kashmere Gate, 2 people...
                </span>
                <span data-l="hi" lang="hi">
                  वैन 1, आज रात <s className="text-escalated decoration-2">4</s> स्टॉप। पहला स्टॉप
                  कश्मीरी गेट के पास, 2 लोग...
                </span>
              </p>
              <p className="type-mono rounded-control bg-surface-sunken px-3 py-2">
                number 4 is not in tonight&apos;s facts
              </p>
              <p className="type-body-sm">
                <T en="The fixed template played instead." hi="उसकी जगह तय टेम्पलेट चला।" />
              </p>
            </motion.div>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          {CHECKS.map((c, i) => {
            const bad = caught && c.en === "Stops";
            const shown = stage >= 3;
            return (
              <motion.span
                key={c.en}
                initial={false}
                animate={{ opacity: shown ? 1 : 0.4 }}
                transition={{ delay: shown ? i * 0.18 : 0 }}
                className={`type-caption inline-flex h-6 items-center gap-1 rounded-tag px-1.5 font-[500] ${
                  bad
                    ? "bg-escalated/10 text-escalated"
                    : shown
                      ? "bg-sheltered-tint text-sheltered"
                      : "bg-surface-sunken text-text-3"
                }`}
              >
                <Icon name={bad ? "close" : "check"} size={16} />
                <T en={c.en} hi={c.hi} />
              </motion.span>
            );
          })}
          <span className="type-caption ml-auto text-text-3">
            {stage >= 3 ? (
              <T en="Checked by code" hi="कोड से जाँचा" />
            ) : (
              <T en="Not checked yet" hi="अभी नहीं जाँचा" />
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

/* Bed given: the van arrives, the clock runs, the caretaker taps. */

export const BED_BEATS: Beat[] = [{ hold: 1500 }, { target: "bed", hold: 2800 }];

type Row = [Display, string, string, string];
const EARLIER: Row[] = [
  ["sheltered", "Bed given, 1 person", "बिस्तर दिया, 1 व्यक्ति", "+0:52"],
  ["escalated", "No answer in 45 min, rerouted", "45 मिनट जवाब नहीं, आगे भेजा", "+1:44"],
];
const NOW: Row = ["sheltered", "Bed given, 2 people", "बिस्तर दिया, 2 लोग", "+1:52"];

export function CaretakerMock({ stage }: { stage: number }) {
  const given = stage >= 2;
  const rows = given ? [NOW, ...EARLIER] : EARLIER;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="type-heading">Mori Gate</span>
        <span className="type-caption text-text-2">
          <T en="Free beds" hi="खाली बिस्तर" />{" "}
          <span className="type-heading text-text tabular-nums">
            <CountTo value={10} from={12} on={given} />
          </span>
        </span>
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
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span
            data-c="bed"
            data-on={stage === 1}
            className={`type-label flex h-11 items-center justify-center gap-1.5 rounded-control ${pressable} ${
              given
                ? "bg-sheltered-tint text-sheltered"
                : stage >= 1
                  ? "bg-primary text-on-primary"
                  : "bg-primary/40 text-on-primary"
            }`}
          >
            {given ? (
              <Done en="Bed given" hi="बिस्तर दिया" />
            ) : (
              <T fixed en="Bed given" hi="बिस्तर दिया" />
            )}
          </span>
          <span className="type-label flex h-11 items-center justify-center rounded-control bg-surface text-text shadow-[0_0_0_1px_var(--line)]">
            <T fixed en="Not arrived" hi="नहीं पहुँचे" />
          </span>
        </div>
      </div>
      <p className="type-caption text-text-3">
        <T en="Earlier tonight" hi="आज रात पहले" />
      </p>
      <ol className={`${panel} -mt-1 px-4`}>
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
              <span className="min-w-0 flex-1">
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
  { hold: 1100 },
  { target: "medical", hold: 2800 },
];

const TALLY: [Display, string, string, number][] = [
  ["sheltered", "Slept in a shelter bed", "शेल्टर के बिस्तर पर सोए", 2],
  ["refused", "Said no, blanket given", "मना किया, कंबल दिया", 2],
  ["medical", "Medical handoff", "मेडिकल हैंडऑफ़", 3],
  ["escalated", "Escalated to the officer", "अफ़सर तक भेजा", 1],
];

export function TallyMock({ stage }: { stage: number }) {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="type-heading">
          <T en="Morning count" hi="सुबह की गिनती" />
        </span>
        <span className="type-mono text-text-3">{stage >= 2 ? "04:00" : "02:00"}</span>
      </div>
      <div className={`${panel} flex items-center gap-3 px-4 py-3`}>
        <StateIcon state={stage >= 1 ? "refused" : "waiting"} />
        <span className="type-body-sm min-w-0 flex-1">
          {stage >= 1 ? (
            <T
              en="Revisit 2.1 at 02:00: said no again, blanket given"
              hi="02:00 बजे 2.1 पर दोबारा: फिर मना किया, कंबल दिया"
            />
          ) : (
            <T en="Revisit 2.1 at 02:00, van on the way" hi="02:00 बजे 2.1 पर दोबारा, वैन रास्ते में" />
          )}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {TALLY.map(([st, en, hi, v]) => {
          const med = st === "medical";
          const lit = med && stage >= 3;
          return (
            <div
              key={en}
              data-c={med ? "medical" : undefined}
              className={`${panel} flex items-center gap-3 p-4 transition-shadow duration-300 ${
                lit
                  ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--escalated)_40%,transparent),0_10px_24px_-14px_color-mix(in_srgb,var(--escalated)_45%,transparent)]"
                  : ""
              }`}
            >
              <span className="num-lg">
                <CountTo value={v} on={stage >= 2} />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <StateIcon state={st} />
                <span className="type-caption text-text-2">
                  <T en={en} hi={hi} />
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-auto min-h-[52px] border-t border-line pt-3">
        <AnimatePresence>
          {stage >= 3 && (
            <motion.p {...pop} className="type-body-sm text-text-2">
              <T
                en="Of 7 people found, 2 slept in a shelter bed. 3 went to a doctor and are not counted as sheltered."
                hi="मिले 7 लोगों में से 2 शेल्टर के बिस्तर पर सोए। 3 डॉक्टर के पास गए और आश्रय में नहीं गिने गए।"
              />
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
