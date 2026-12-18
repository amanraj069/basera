"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "../icons/Icon";
import { StateIcon } from "../StateGlyph";
import { Segmented } from "../Segmented";
import { T } from "../T";
import type { Display } from "@/lib/night";

// Small, complete pictures of the real screens, filled from a simulated
// night. Static: nothing loops and nothing moves on scroll.

export function Window({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-[440px] flex-col overflow-hidden rounded-window border border-line bg-surface shadow-[var(--highlight),var(--sh-md)]">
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
      <div className="min-h-0 flex-1 bg-bg p-5">{children}</div>
    </div>
  );
}

const panel = "rounded-panel border border-line bg-surface";

export function ReportMock() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className={`relative min-h-0 flex-1 overflow-hidden ${panel} bg-surface-sunken`}>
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
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full text-brand">
          <Icon name="pin" size={24} />
        </span>
        <span className="type-caption absolute bottom-2.5 left-2.5 inline-flex h-7 items-center gap-1.5 rounded-control border border-line bg-surface px-2 text-text-2">
          <Icon name="locate" size={16} />
          <T en="Use my location" hi="मेरी जगह लें" />
        </span>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3">
        <span className="type-label">
          <T en="People" hi="लोग" />
        </span>
        <span className="ml-auto inline-flex h-9 items-stretch overflow-hidden rounded-control border border-line bg-surface">
          <span className="grid w-9 place-items-center text-text-2">
            <Icon name="minus" size={16} />
          </span>
          <span className="type-heading grid w-12 place-items-center border-x border-line tabular-nums">
            2
          </span>
          <span className="grid w-9 place-items-center text-text-2">
            <Icon name="plus" size={16} />
          </span>
        </span>
        <span className="type-label">
          <T en="Landmark" hi="निशानी" />
        </span>
        <span className="type-body-sm flex h-9 items-center gap-2 rounded-control border border-line bg-surface px-3">
          <span className="min-w-0 flex-1 truncate">
            <T en="under the flyover, near gate 2" hi="फ़्लाईओवर के नीचे, गेट 2 के पास" />
          </span>
          <span className="type-mono text-text-3">30/80</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="type-caption inline-flex items-center gap-1.5 text-text-2">
          <Icon name="pin-rounded" size={16} />
          <T en="Shown to the public as" hi="सबको ऐसे दिखेगा:" />
          <span className="font-mono">28.67, 77.23</span>
        </span>
        <span className="type-label inline-flex h-9 items-center rounded-control bg-primary px-4 text-on-primary">
          <T en="Send report" hi="सूचना भेजें" />
        </span>
      </div>
    </div>
  );
}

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

export function PlanMock() {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="type-heading">
          <T en="Tonight's plan" hi="आज रात की योजना" />
        </span>
        <span className="type-mono text-text-3">22:00</span>
      </div>
      {PLAN.map((v) => (
        <div key={v.van} className={`${panel} p-4`}>
          <p className="type-label flex items-center gap-2">
            <Icon name="van" size={16} className="text-text-2" />
            <T en={`Van ${v.van}`} hi={`वैन ${v.van}`} />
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
                <span className="type-caption text-text-2">
                  {s.bed} · {s.m} <T en="min" hi="मिनट" />
                </span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="type-caption inline-flex items-center gap-1.5 text-text-2">
          <Icon name="timer" size={16} />
          <T en="Nothing moves until approved" hi="मंज़ूरी के बिना कुछ नहीं चलता" />
        </span>
        <span className="type-label inline-flex h-9 items-center rounded-control bg-primary px-4 text-on-primary">
          <T en="Approve plan" hi="योजना मंज़ूर करें" />
        </span>
      </div>
    </div>
  );
}

const BARS = [6, 10, 16, 9, 20, 26, 14, 22, 30, 18, 12, 24, 28, 16, 10, 20, 26, 12, 8, 18, 24, 14];

export function BriefingMock() {
  const [view, setView] = useState<"passed" | "caught">("passed");
  const passed = view === "passed";
  const n = (x: string) => (
    <span className="underline decoration-brand decoration-2 underline-offset-4">{x}</span>
  );
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="type-heading">
          <T en="Briefing, Van 1" hi="ब्रीफ़िंग, वैन 1" />
        </span>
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
      </div>
      <div className={`${panel} flex flex-1 flex-col p-4`}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
            <Icon name="play" size={16} />
          </span>
          <span
            className="flex h-8 flex-1 items-center gap-[3px] overflow-hidden"
            aria-hidden="true"
          >
            {BARS.map((h, i) => (
              <span
                key={i}
                className={`w-[3px] shrink-0 rounded-full ${i < 9 ? "bg-brand" : "bg-line-strong"}`}
                style={{ height: h }}
              />
            ))}
          </span>
          <span className="type-mono text-text-3">0:38</span>
        </div>
        {passed ? (
          <p className="type-body-sm mt-4">
            <span data-l="en">
              Van {n("1")}, {n("3")} stops tonight. First stop near Kashmere Gate, {n("2")} people,
              bed at Mori Gate. Severe night, revisit at {n("02:00")}.
            </span>
            <span data-l="hi" lang="hi">
              वैन {n("1")}, आज रात {n("3")} स्टॉप। पहला स्टॉप कश्मीरी गेट के पास, {n("2")} लोग, बिस्तर मोरी
              गेट में। कड़ी ठंड, रात {n("02:00")} बजे दोबारा जाना है।
            </span>
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <p className="type-body-sm text-text-2">
              <span data-l="en">
                Van 1, <s className="text-escalated decoration-2">4</s> stops tonight. First stop
                near Kashmere Gate, 2 people...
              </span>
              <span data-l="hi" lang="hi">
                वैन 1, आज रात <s className="text-escalated decoration-2">4</s> स्टॉप। पहला स्टॉप कश्मीरी
                गेट के पास, 2 लोग...
              </span>
            </p>
            <p className="type-mono rounded-control border border-line bg-surface-sunken px-3 py-2">
              number 4 is not in tonight&apos;s facts
            </p>
            <p className="type-body-sm">
              <T en="The fixed template played instead." hi="उसकी जगह तय टेम्पलेट चला।" />
            </p>
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          {[
            { en: "Van", hi: "वैन" },
            { en: "Stops", hi: "स्टॉप" },
            { en: "People", hi: "लोग" },
            { en: "Revisit", hi: "दोबारा" },
          ].map((c) => {
            const bad = !passed && c.en === "Stops";
            return (
              <span
                key={c.en}
                className={`type-caption inline-flex h-6 items-center gap-1 rounded-tag border px-1.5 font-[500] ${
                  bad ? "border-escalated/40 text-escalated" : "border-line text-text-2"
                }`}
              >
                <Icon name={bad ? "close" : "check"} size={16} />
                <T en={c.en} hi={c.hi} />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const EARLIER: [Display, string, string, string][] = [
  ["sheltered", "Bed given, 1 person", "बिस्तर दिया, 1 व्यक्ति", "+0:52"],
  ["escalated", "No answer in 45 min, rerouted", "45 मिनट जवाब नहीं, आगे भेजा", "+1:44"],
];

export function CaretakerMock() {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="type-heading">Mori Gate</span>
        <span className="type-caption text-text-2">
          <T en="Free beds" hi="खाली बिस्तर" />{" "}
          <span className="type-heading text-text tabular-nums">12</span>
        </span>
      </div>
      <div className={`${panel} p-4`}>
        <div className="flex items-start gap-3">
          <StateIcon state="waiting" size={20} />
          <div className="min-w-0 flex-1">
            <p className="type-heading">
              <T en="2 people from Van 1" hi="वैन 1 से 2 लोग" />
            </p>
            <p className="type-caption text-text-2">
              <T en="Picked up, not counted yet. Reroutes in" hi="गाड़ी में, अभी नहीं गिने। आगे भेजने में" />{" "}
              <span className="font-mono">38:20</span>
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="type-label flex h-11 items-center justify-center rounded-control bg-primary text-on-primary">
            <T en="Bed given" hi="बिस्तर दिया" />
          </span>
          <span className="type-label flex h-11 items-center justify-center rounded-control border border-line bg-surface text-text">
            <T en="Not arrived" hi="नहीं पहुँचे" />
          </span>
        </div>
      </div>
      <p className="type-caption text-text-3">
        <T en="Earlier tonight" hi="आज रात पहले" />
      </p>
      <ol className={`${panel} -mt-1 px-4`}>
        {EARLIER.map(([st, en, hi, at]) => (
          <li
            key={en}
            className="type-body-sm flex items-center gap-3 border-b border-line py-2.5 last:border-b-0"
          >
            <StateIcon state={st} />
            <span className="min-w-0 flex-1">
              <T en={en} hi={hi} />
            </span>
            <span className="type-mono text-text-3">{at}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const TALLY: [Display, string, string, number][] = [
  ["sheltered", "Slept in a shelter bed", "शेल्टर के बिस्तर पर सोए", 2],
  ["refused", "Said no, blanket given", "मना किया, कंबल दिया", 2],
  ["medical", "Medical handoff, not counted", "मेडिकल, नहीं गिना", 3],
  ["escalated", "Escalated to the officer", "अफ़सर तक भेजा", 1],
];

export function TallyMock() {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span className="type-heading">
          <T en="Morning count" hi="सुबह की गिनती" />
        </span>
        <span className="type-mono text-text-3">04:00</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {TALLY.map(([st, en, hi, v]) => (
          <div key={en} className={`${panel} flex items-center gap-3 p-4`}>
            <span className="num-lg">{v}</span>
            <span className="flex min-w-0 flex-col gap-1">
              <StateIcon state={st} />
              <span className="type-caption text-text-2">
                <T en={en} hi={hi} />
              </span>
            </span>
          </div>
        ))}
      </div>
      <p className="type-body-sm mt-auto border-t border-line pt-3 text-text-2">
        <T
          en="Of 7 people found, 2 slept in a shelter bed. 3 went to a doctor and are not counted as sheltered."
          hi="मिले 7 लोगों में से 2 शेल्टर के बिस्तर पर सोए। 3 डॉक्टर के पास गए और आश्रय में नहीं गिने गए।"
        />
      </p>
    </div>
  );
}
