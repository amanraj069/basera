"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { createContext, useContext, useRef, type ReactNode } from "react";
import { CameraSlash, Crosshair, MapPin, Timer } from "@phosphor-icons/react";
import { DataTag } from "../DataTag";
import { StateGlyph } from "../StateGlyph";
import { T } from "../T";
import type { Display } from "@/lib/night";

// Pieces of the real screens, drawn small for the home page. They are
// pictures, so they are hidden from screen readers and cannot be focused.

const EASE = [0.22, 1, 0.36, 1] as const;
const EXAMPLE = "An example built from a simulated night";

function Window({
  title,
  children,
  className = "",
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[14px] border border-line bg-surface shadow-[var(--highlight),0_1px_2px_rgba(10,24,34,0.05),0_24px_48px_-24px_rgba(10,24,34,0.28)] ${className}`}
    >
      <div className="flex h-10 items-center justify-between gap-3 border-b border-line px-4">
        <span className="type-body-sm truncate font-[600]">{title}</span>
        <DataTag tag="SIMULATED" align="end" source={EXAMPLE} />
      </div>
      {children}
    </div>
  );
}

// How far the card has scrolled through the screen, 0 to 1, for its layers.
const StageScroll = createContext<MotionValue<number> | null>(null);

// The picture area of a card: soft light from above, the window rising
// out of the bottom edge as the card scrolls up the screen.
export function Stage({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const glowY = useTransform(scrollYProgress, [0, 1], [-30, 30]);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      inert
      className={`relative h-[272px] overflow-hidden border-b border-line bg-panel px-8 pt-8 select-none max-sm:px-4 ${className}`}
    >
      <motion.div
        className="pointer-events-none absolute -inset-y-10 inset-x-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_10%,color-mix(in_srgb,var(--brand)_11%,transparent),transparent)]"
        style={still ? undefined : { y: glowY }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--line-strong)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,black,transparent)] bg-[size:18px_18px] opacity-60" />
      <StageScroll.Provider value={still ? null : scrollYProgress}>
        <Layer speed={1}>{children}</Layer>
      </StageScroll.Provider>
    </div>
  );
}

// A layer of a card's picture. Faster layers rise further, so windows that
// sit side by side part a little as the page scrolls.
export function Layer({
  children,
  speed = 1,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
}) {
  const progress = useContext(StageScroll);
  const own = useScroll().scrollYProgress;
  const y = useTransform(progress ?? own, [0, 1], [56 * speed, -28 * speed]);
  if (!progress) return <div className={`relative ${className}`}>{children}</div>;
  return (
    <motion.div className={`relative ${className}`} style={{ y }}>
      {children}
    </motion.div>
  );
}

export function ReportMock() {
  const still = useReducedMotion();
  return (
    <Window title={<T en="Report someone outside" hi="बाहर सो रहे व्यक्ति की सूचना" />}>
      <div className="flex flex-col gap-3 p-4">
        <div className="relative h-[112px] overflow-hidden rounded-[10px] border border-line bg-surface-sunken">
          <svg viewBox="0 0 320 112" className="absolute inset-0 size-full" fill="none">
            <path d="M-10 78 C 80 60 140 96 330 52" stroke="var(--brand-tint)" strokeWidth="14" />
            <path d="M-10 30 L 330 44" stroke="var(--line-strong)" strokeWidth="5" />
            <path d="M120 -10 L 150 122" stroke="var(--line-strong)" strokeWidth="5" />
            <path d="M230 -10 L 214 122" stroke="var(--line)" strokeWidth="3" />
            <path d="M-10 100 L 330 92" stroke="var(--line)" strokeWidth="3" />
          </svg>
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            {!still && (
              <motion.span
                className="absolute inset-0 rounded-full bg-brand"
                animate={{ scale: [1, 2.8], opacity: [0.35, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            <span className="relative block size-3.5 rounded-full border-2 border-surface bg-brand shadow-[0_2px_6px_rgba(10,24,34,0.3)]" />
          </span>
          <span className="type-body-sm absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-[6px] border border-line bg-surface px-1.5 py-0.5 text-[11px] text-text-2">
            <Crosshair size={12} />
            <T en="Use my location" hi="मेरी जगह लें" />
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="type-body-sm font-[600]">
            <T en="People" hi="लोग" />
          </span>
          <span className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-[7px] border border-line-strong text-text-2">
              −
            </span>
            <span className="w-5 text-center font-mono text-[18px] font-[500]">2</span>
            <span className="flex size-7 items-center justify-center rounded-[7px] border border-line-strong text-text-2">
              +
            </span>
          </span>
        </div>
        <div className="type-body-sm flex h-9 items-center rounded-[8px] border border-line-strong px-3 text-text">
          <T en="under the flyover, near gate 2" hi="फ़्लाईओवर के नीचे, गेट 2 के पास" />
          {!still && (
            <motion.span
              className="ml-0.5 inline-block h-4 w-px bg-text"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 1.1, repeat: Infinity, times: [0, 0.5, 1] }}
            />
          )}
        </div>
        <p className="text-[11.5px] text-text-3">
          <T en="Shown to the public as" hi="सबको ऐसे दिखेगा:" />{" "}
          <span className="font-mono">28.67, 77.23</span>
        </p>
      </div>
    </Window>
  );
}

const TRAIL: {
  state: Display;
  en: string;
  hi: string;
  at: string;
  note: { en: string; hi: string };
}[] = [
  {
    state: "waiting",
    en: "Picked up",
    hi: "गाड़ी में बैठाया",
    at: "23:12",
    note: { en: "Not counted yet", hi: "अभी नहीं गिना" },
  },
  {
    state: "sheltered",
    en: "Bed given",
    hi: "बिस्तर दिया",
    at: "23:31",
    note: { en: "Counted as sheltered", hi: "आश्रय में गिना" },
  },
  {
    state: "medical",
    en: "Medical handoff",
    hi: "मेडिकल मदद",
    at: "23:40",
    note: { en: "Never counted", hi: "कभी नहीं गिना" },
  },
  {
    state: "escalated",
    en: "No answer, 45 min",
    hi: "45 मिनट कोई जवाब नहीं",
    at: "00:16",
    note: { en: "Sent to the next shelter", hi: "अगले आश्रय भेजा" },
  },
];

export function CaretakerMock() {
  const still = useReducedMotion();
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 max-md:grid-cols-1">
      <Layer speed={0.4}>
        <Window title={<T en="Shelter caretaker" hi="आश्रय देखभालकर्ता" />}>
          <div className="flex flex-col gap-4 p-4">
            <div className="flex items-center gap-4">
              <svg width="64" height="64" viewBox="0 0 64 64" className="shrink-0 -rotate-90">
                <circle cx="32" cy="32" r={r} stroke="var(--line)" strokeWidth="4" fill="none" />
                <motion.circle
                  cx="32"
                  cy="32"
                  r={r}
                  stroke="var(--waiting)"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  initial={{ strokeDashoffset: c * 0.15 }}
                  animate={still ? undefined : { strokeDashoffset: [c * 0.15, c * 0.85] }}
                  transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
                />
              </svg>
              <div className="min-w-0">
                <p className="eyebrow text-[11px]">
                  <T en="On the way" hi="रास्ते में" />
                </p>
                <p className="mt-1 font-[600]">
                  <T en="2 people in Van 1" hi="वैन 1 में 2 लोग" />
                </p>
                <p className="type-body-sm text-text-2">
                  <T en="Reroutes in" hi="आगे भेजने में" /> <span className="font-mono">38:20</span>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <motion.span
                className="type-body-sm flex h-10 items-center justify-center rounded-[8px] bg-sheltered font-[600] text-on-state"
                animate={still ? undefined : { scale: [1, 1, 0.96, 1, 1] }}
                transition={{ duration: 4, repeat: Infinity, times: [0, 0.6, 0.66, 0.72, 1] }}
              >
                <T en="Bed given" hi="बिस्तर दिया" />
              </motion.span>
              <span className="type-body-sm flex h-10 items-center justify-center rounded-[8px] border border-line-strong font-[500] text-text-2">
                <T en="Not arrived" hi="नहीं पहुँचे" />
              </span>
            </div>
          </div>
        </Window>
      </Layer>
      <Layer speed={0.9} className="max-md:hidden">
        <Window title={<T en="Tonight's trail" hi="आज रात का क्रम" />}>
          <ol className="px-4 py-1">
            {TRAIL.map((t, i) => (
              <motion.li
                key={t.en}
                className="flex items-start gap-3 border-b border-line py-2.5 last:border-b-0"
                initial={still ? false : { opacity: 0, x: 8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.12, ease: EASE }}
              >
                <span className="mt-1.5">
                  <StateGlyph state={t.state} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="type-body-sm block font-[600]">
                    <T en={t.en} hi={t.hi} />
                  </span>
                  <span className="block text-[12px] text-text-2">
                    <T en={t.note.en} hi={t.note.hi} />
                  </span>
                </span>
                <span className="font-mono text-[12px] text-text-3">{t.at}</span>
              </motion.li>
            ))}
          </ol>
        </Window>
      </Layer>
    </div>
  );
}

const BARS = [
  6, 10, 16, 9, 20, 26, 14, 22, 30, 18, 12, 24, 28, 16, 10, 20, 26, 12, 8, 18, 24, 14, 10, 6,
];

export function BriefingMock() {
  const still = useReducedMotion();
  const checks = [
    { en: "Van", hi: "वैन" },
    { en: "Stops", hi: "स्टॉप" },
    { en: "People", hi: "लोग" },
    { en: "Revisit", hi: "दोबारा" },
  ];
  return (
    <Window title={<T en="Crew briefing, Van 1" hi="क्रू ब्रीफ़िंग, वैन 1" />}>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="flex h-8 flex-1 items-center gap-[3px]">
            {BARS.map((h, i) => (
              <motion.span
                key={i}
                className={`w-[3px] rounded-full ${i < 10 ? "bg-brand" : "bg-line-strong"}`}
                style={{ height: h }}
                animate={still ? undefined : { scaleY: [0.55, 1, 0.7] }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  repeatType: "mirror",
                  delay: i * 0.05,
                  ease: "easeInOut",
                }}
              />
            ))}
          </span>
          <span className="font-mono text-[12px] text-text-3">0:14 / 0:38</span>
        </div>
        <p className="text-[14px] leading-[22px] text-text">
          <T
            en="Van 1, three stops tonight. First stop near Kashmere Gate, two people, bed at Mori Gate Terminal 2. Severe night, revisit at 02:00."
            hi="वैन 1, आज रात तीन स्टॉप। पहला स्टॉप कश्मीरी गेट के पास, दो लोग, बिस्तर मोरी गेट टर्मिनल 2 में। कड़ी ठंड, रात 2 बजे दोबारा जाना है।"
          />
        </p>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {checks.map((c, i) => (
            <motion.span
              key={c.en}
              className="inline-flex items-center gap-1.5 rounded-full border border-sheltered/25 bg-sheltered-tint px-2.5 py-1 text-[12px] font-[500] text-sheltered"
              initial={still ? false : { opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: 0.3 + i * 0.12, ease: EASE }}
            >
              <svg width="10" height="10" viewBox="0 0 10 10">
                <path
                  d="M1.5 5.2 4 7.5l4.5-5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <T en={c.en} hi={c.hi} />
            </motion.span>
          ))}
          <span className="ml-auto text-[12px] text-text-2">
            <T en="Checked by code" hi="कोड से जाँचा" />
          </span>
        </div>
      </div>
    </Window>
  );
}

const KEPT = [
  {
    icon: CameraSlash,
    t: { en: "No photos, no names", hi: "न फ़ोटो, न नाम" },
    b: {
      en: "Not for people outside, not for caretakers.",
      hi: "न बाहर सो रहे लोगों के, न देखभालकर्ताओं के।",
    },
  },
  {
    icon: MapPin,
    t: { en: "Exact spot for one crew", hi: "सटीक जगह सिर्फ़ एक क्रू को" },
    b: {
      en: "Everyone else sees it rounded to about 1 km.",
      hi: "बाकी सबको लगभग 1 किमी तक गोल दिखती है।",
    },
  },
  {
    icon: Timer,
    t: { en: "Gone in 48 hours", hi: "48 घंटे में मिट जाती है" },
    b: { en: "Every report deletes itself.", hi: "हर सूचना अपने आप मिट जाती है।" },
  },
];

export function KeptList() {
  return (
    <ul className="flex flex-col">
      {KEPT.map(({ icon: Icon, t, b }) => (
        <li
          key={t.en}
          className="flex gap-3 border-b border-line py-3.5 first:pt-0 last:border-b-0"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-line bg-panel text-text-2">
            <Icon size={16} aria-hidden="true" />
          </span>
          <span>
            <span className="type-body-sm block font-[600]">
              <T en={t.en} hi={t.hi} />
            </span>
            <span className="type-body-sm block text-text-2">
              <T en={b.en} hi={b.hi} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
