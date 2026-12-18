"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  type MotionValue,
} from "motion/react";
import type { Words } from "@/lib/lang";
import { Arrow } from "../Arrow";
import { T, W } from "../T";
import { ServiceChips } from "./Services";
import { Snowflake } from "../Snowflake";
import { DemoCursor, useDemo, type Beat } from "./Demo";
import { Vignette } from "./Vignettes";
import {
  BED_BEATS,
  BRIEFING_BEATS,
  BriefingMock,
  CaretakerMock,
  PLAN_BEATS,
  PlanMock,
  REPORT_BEATS,
  ReportMock,
  TALLY_BEATS,
  TallyMock,
  Window,
} from "./Mocks";

type Key = "report" | "plan" | "briefing" | "bed" | "tally";

interface Moment {
  id: Key;
  at: string;
  tab: Words;
  role: Words;
  title: Words;
  body: Words;
  // Short points beside the demo. at is the demo stage that reaches each.
  points: (Words & { at: number })[];
  services: string[];
  link: { href: string; w: Words };
  window: Words;
  beats: Beat[];
  Mock: ComponentType<{ stage: number }>;
}

const MOMENTS: Moment[] = [
  {
    id: "report",
    at: "21:40",
    tab: { en: "Report", hi: "सूचना" },
    role: { en: "Passerby", hi: "राहगीर" },
    title: { en: "Share a pin, not a photo.", hi: "पिन भेजिए, फ़ोटो नहीं।" },
    body: {
      en: "A spot, a head count and a landmark note. No photos and no names, ever.",
      hi: "एक जगह, लोगों की गिनती और एक पहचान नोट। कभी कोई फ़ोटो या नाम नहीं।",
    },
    points: [
      {
        en: "The exact spot goes only to the crew sent there",
        hi: "सटीक जगह सिर्फ़ उस क्रू को दिखती है जिसे वहाँ भेजा गया",
        at: 2,
      },
      {
        en: "Only a head count, nothing else about them",
        hi: "सिर्फ़ गिनती, उनके बारे में और कुछ नहीं",
        at: 3,
      },
      { en: "Deletes itself after 48 hours", hi: "48 घंटे बाद अपने आप मिट जाती है", at: 5 },
    ],
    services: ["dynamodb"],
    link: { href: "/report", w: { en: "Share a location", hi: "जगह बताइए" } },
    window: { en: "Share a location", hi: "जगह बताइए" },
    beats: REPORT_BEATS,
    Mock: ReportMock,
  },
  {
    id: "plan",
    at: "22:00",
    tab: { en: "Plan", hi: "योजना" },
    role: { en: "Night officer", hi: "रात के अफ़सर" },
    title: { en: "Code plans, the officer approves.", hi: "कोड योजना बनाता है, अफ़सर मंज़ूरी देता है।" },
    body: {
      en: "Pins become stops, each with the nearest free bed by road. No van moves until a person signs off.",
      hi: "पिनें स्टॉप बनती हैं, हर एक को सड़क से सबसे पास का खाली बिस्तर। किसी इंसान की मंज़ूरी से पहले कोई वैन नहीं चलती।",
    },
    points: [
      {
        en: "Each stop gets the nearest free bed by road",
        hi: "हर जगह को सड़क से सबसे पास का खाली बिस्तर मिलता है",
        at: 1,
      },
      {
        en: "Waits up to 20 minutes for the officer, then asks again",
        hi: "अफ़सर का 20 मिनट तक इंतज़ार, फिर दोबारा पूछती है",
        at: 2,
      },
      { en: "Every van and every stop runs on its own", hi: "हर वैन और हर जगह अलग चलती है", at: 3 },
    ],
    services: ["location", "step-functions"],
    link: { href: "/about#night", w: { en: "How a night runs", hi: "एक रात कैसे चलती है" } },
    window: { en: "Control room", hi: "कंट्रोल रूम" },
    beats: PLAN_BEATS,
    Mock: PlanMock,
  },
  {
    id: "briefing",
    at: "22:30",
    tab: { en: "Briefing", hi: "ब्रीफ़िंग" },
    role: { en: "Van crew", hi: "वैन क्रू" },
    title: { en: "A Hindi briefing, checked by code.", hi: "हिंदी ब्रीफ़िंग, कोड से जाँची हुई।" },
    body: {
      en: "The model only writes. Code checks every number against the plan before anyone hears it.",
      hi: "मॉडल सिर्फ़ लिखता है। किसी के सुनने से पहले कोड हर संख्या को योजना से मिलाता है।",
    },
    points: [
      { en: "Nova Micro only writes the words", hi: "Nova Micro सिर्फ़ शब्द लिखता है", at: 2 },
      {
        en: "Code checks every number before the crew sees it",
        hi: "क्रू के देखने से पहले कोड हर संख्या जाँचता है",
        at: 3,
      },
      { en: "Polly reads it aloud in the van", hi: "Polly इसे वैन में पढ़कर सुनाता है", at: 4 },
    ],
    services: ["bedrock", "polly"],
    link: { href: "/about#night", w: { en: "How the check works", hi: "जाँच कैसे होती है" } },
    window: { en: "Van crew", hi: "वैन क्रू" },
    beats: BRIEFING_BEATS,
    Mock: BriefingMock,
  },
  {
    id: "bed",
    at: "23:40",
    tab: { en: "Bed given", hi: "बिस्तर दिया" },
    role: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    title: { en: "One tap means one bed.", hi: "एक टैप, एक बिस्तर।" },
    body: {
      en: "Picked up is not sheltered. Only the caretaker's tap counts, and silence never goes unnoticed.",
      hi: "गाड़ी में बैठना आश्रय नहीं है। सिर्फ़ देखभालकर्ता का टैप गिना जाता है, और चुप्पी कभी अनदेखी नहीं होती।",
    },
    points: [
      { en: "Picked up is not counted yet", hi: "गाड़ी में बैठाना अभी गिना नहीं जाता", at: 1 },
      {
        en: "The caretaker's tap is what counts a bed",
        hi: "देखभालकर्ता के टैप से ही बिस्तर गिना जाता है",
        at: 2,
      },
      {
        en: "No tap in 45 minutes and the stop is rerouted",
        hi: "45 मिनट में टैप न हो तो जगह दोबारा भेजी जाती है",
        at: 2,
      },
    ],
    services: ["step-functions", "sns"],
    link: {
      href: "/about#night",
      w: { en: "What happens on a timeout", hi: "समय सीमा पर क्या होता है" },
    },
    window: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    beats: BED_BEATS,
    Mock: CaretakerMock,
  },
  {
    id: "tally",
    at: "04:00",
    tab: { en: "Tally", hi: "गिनती" },
    role: { en: "Morning", hi: "सुबह" },
    title: { en: "An honest morning count.", hi: "सुबह की सच्ची गिनती।" },
    body: {
      en: "The night always runs to 04:00. Then code counts it, and a doctor visit is never called a bed.",
      hi: "रात हमेशा 04:00 तक चलती है। फिर कोड गिनता है, और डॉक्टर के पास जाना कभी बिस्तर नहीं कहलाता।",
    },
    points: [
      {
        en: "Anyone who said no gets a second visit at 02:00",
        hi: "जिसने मना किया उसके पास 02:00 बजे दोबारा जाते हैं",
        at: 1,
      },
      { en: "Code counts the night at 04:00", hi: "04:00 बजे कोड रात की गिनती करता है", at: 2 },
      {
        en: "A medical handoff is never counted as sheltered",
        hi: "मेडिकल हैंडऑफ़ कभी आश्रय में नहीं गिना जाता",
        at: 3,
      },
    ],
    services: ["step-functions", "s3"],
    link: { href: "/night", w: { en: "Watch a night replay", hi: "एक रात का रीप्ले देखें" } },
    window: { en: "Morning view", hi: "सुबह का हाल" },
    beats: TALLY_BEATS,
    Mock: TallyMock,
  },
];

// The steps behind the demo, each lighting up as the demo reaches it.
// Scroll, in vh, between two steps while the section is pinned.
const STEP = 70;
const N = MOMENTS.length;
// How long a finished step rests before the next one, in seconds.
const IDLE = 1.8;
// The header height. The pinned section sits just below it.
const BAR = 64;
const EASE = [0.22, 1, 0.36, 1] as const;

// Pinning needs room for the whole panel: a wide and tall enough screen.
function usePinned() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = matchMedia("(min-width: 1024px) and (min-height: 600px)");
    const set = () => setOn(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);
  return on;
}

// The tab strip. On a wide screen the pill follows the scroll: still for the
// first part of a step, leaning a little toward the next tab, then gliding
// across when the step changes.
function Tabs({
  index,
  pick,
  progress,
  countdown,
}: {
  index: number;
  pick: (i: number) => void;
  progress: MotionValue<number> | null;
  countdown: ReactNode;
}) {
  const still = useReducedMotion();
  const list = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const spots = useRef<{ l: number; r: number }[]>([]);
  const placed = useRef(false);
  const x = useSpring(0, { stiffness: 420, damping: 36, mass: 0.6 });
  const w = useSpring(0, { stiffness: 420, damping: 36, mass: 0.6 });

  const place = useCallback(
    (p: number) => {
      const R = spots.current;
      if (!R.length) return;
      const pos = Math.min(N - 1, Math.max(0, p * (N - 1)));
      const a = Math.round(pos);
      const d = pos - a;
      const cur = R[a]!;
      const toward = d > 0 ? R[a + 1] : d < 0 ? R[a - 1] : undefined;
      let l = cur.l;
      let r = cur.r;
      if (toward && !still) {
        const k = Math.pow(Math.abs(d) / 0.5, 2) * 0.14;
        if (d > 0) {
          l += (toward.l - cur.l) * k * 0.1;
          r += (toward.r - cur.r) * k;
        } else {
          l += (toward.l - cur.l) * k;
          r += (toward.r - cur.r) * k * 0.1;
        }
      }
      if (!placed.current) {
        x.jump(l);
        w.jump(r - l);
        placed.current = true;
      } else {
        x.set(l);
        w.set(r - l);
      }
    },
    [x, w, still],
  );

  // Off the pin the pill simply sits on the chosen tab.
  const at = progress ? null : index;
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      spots.current = tabs.current.map((t) => ({
        l: t?.offsetLeft ?? 0,
        r: (t?.offsetLeft ?? 0) + (t?.offsetWidth ?? 0),
      }));
      place(progress ? progress.get() : (at ?? 0) / (N - 1));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [place, progress, at]);
  useMotionValueEvent(progress ?? x, "change", (p) => {
    if (progress) place(p);
  });

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = Math.min(N - 1, Math.max(0, index + d));
    pick(i);
    tabs.current[i]?.focus();
  };

  return (
    <div className="flex justify-center overflow-x-auto pb-1">
      <div
        ref={list}
        role="tablist"
        aria-label="One night"
        onKeyDown={onKey}
        className="relative z-0 inline-flex rounded-full bg-surface-sunken p-1.5 shadow-[inset_0_1px_2px_rgba(16,42,68,0.08),0_0_0_1px_var(--line)] max-sm:w-full"
      >
        <motion.span
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-0 -z-10 rounded-full bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs),0_6px_14px_-8px_rgba(16,42,68,0.25)]"
          style={{ x, width: w }}
        />
        {MOMENTS.map((m, i) => {
          const on = i === index;
          return (
            <button
              key={m.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`moment-${m.id}`}
              aria-selected={on}
              aria-controls="moment-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => pick(i)}
              className={`relative flex h-11 shrink-0 items-center gap-2.5 overflow-hidden rounded-full px-5 transition-colors duration-200 max-sm:px-3.5 ${
                on ? "text-text" : "text-text-2 hover:text-text"
              }`}
            >
              <span
                className={`type-caption tabular-nums transition-colors duration-200 max-sm:hidden ${
                  on ? "text-brand" : "text-text-3"
                }`}
              >
                {m.at}
              </span>
              <span className="type-label">
                <T fixed en={m.tab.en} hi={m.tab.hi} />
              </span>
              {on && countdown}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// One night told by the clock. On a wide screen the section pins: one scroll
// gesture moves exactly one step, the window stays put while its screen
// changes, and a finished step rests a moment before moving on. On a phone
// the tabs move on by themselves and a tap plays any step again.
export function HowItWorks() {
  const still = useReducedMotion();
  const pinned = usePinned() && !still;
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [engaged, setEngaged] = useState(false);
  const [restart, setRestart] = useState(0);
  const [demoDone, setDemoDone] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.4 });
  const m = MOMENTS[index]!;

  const current = useRef(0);
  const show = useCallback((i: number, again = false) => {
    if (i === current.current && !again) return;
    current.current = i;
    setIndex(i);
    setRun((r) => r + 1);
    setDemoDone(false);
  }, []);

  // While pinned the scroll picks the step, rounded to the nearest one. The
  // position is measured fresh each time: a cached one goes stale when the
  // page above changes height after load, and the steps would stop changing.
  const progress = useMotionValue(0);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!pinned) return;
    let last = -1;
    const check = () => {
      const el = track.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const range = el.offsetHeight - (innerHeight - BAR);
      const p = Math.min(1, Math.max(0, (BAR - r.top) / range));
      // Engaged while the section holds the screen: pinned, or close enough
      // that the next glide will pin it.
      const on = r.top <= innerHeight * 0.4 && r.bottom >= innerHeight - 80;
      setEngaged((e) => (e === on ? e : on));
      if (p === last) return;
      last = p;
      progress.set(p);
      show(Math.min(N - 1, Math.round(p * (N - 1))));
      // The rest starts over once scrolling stops.
      clearTimeout(settle.current);
      settle.current = setTimeout(() => setRestart((n) => n + 1), 140);
    };
    check();
    addEventListener("scroll", check, { passive: true });
    addEventListener("resize", check);
    // The page above can grow after load, which moves this section.
    const ro = new ResizeObserver(check);
    ro.observe(document.body);
    return () => {
      removeEventListener("scroll", check);
      removeEventListener("resize", check);
      ro.disconnect();
      clearTimeout(settle.current);
    };
  }, [pinned, progress, show]);

  // Glide to the middle of a step. Input waits a moment so the glide can finish.
  const lockUntil = useRef(0);
  const goTo = useCallback((k: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY - BAR;
    const range = el.offsetHeight - (innerHeight - BAR);
    lockUntil.current = performance.now() + 480;
    scrollTo({ top: top + range * (k / (N - 1)), behavior: "smooth" });
  }, []);

  // One gesture, one step. While pinned, a burst of wheel events with no gap
  // over 140ms moves exactly one step and the rest of it, momentum included,
  // is held back. From the first step up, or the last step down, a fresh
  // gesture lets the page carry on. Arriving from above or below catches the
  // visitor on the first or last step.
  useEffect(() => {
    if (!pinned) return;
    const g = { last: 0, releasing: false, handled: false, dir: 0, start: 0, peak: 0 };
    const stepFrom = (dir: 1 | -1) => {
      const el = track.current;
      if (!el) return "none" as const;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      const range = el.offsetHeight - (vh - BAR);
      if (r.top <= BAR + 1 && r.bottom >= vh - 1) {
        const p = Math.min(0.999999, Math.max(0, (BAR - r.top) / range));
        const next = Math.min(N - 1, Math.round(p * (N - 1))) + dir;
        if (next < 0 || next > N - 1) return "release" as const;
        goTo(next);
        return "step" as const;
      }
      return { r, vh };
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < 1) return;
      const now = performance.now();
      const dir = e.deltaY > 0 ? 1 : -1;
      const size = Math.abs(e.deltaY);
      const fresh =
        now - g.last > 140 ||
        dir !== g.dir ||
        (now > lockUntil.current && size > g.peak * 1.6 && size > 12) ||
        (now > lockUntil.current && now - g.start > 1100);
      if (fresh) {
        g.releasing = false;
        g.handled = false;
        g.dir = dir;
        g.start = now;
        g.peak = size;
      } else {
        g.peak = Math.max(size, g.peak * 0.85);
      }
      g.last = now;
      if (g.releasing) return;
      if (g.handled || now < lockUntil.current) {
        const el = track.current?.getBoundingClientRect();
        if (el && el.top <= BAR + 1 && el.bottom >= innerHeight - 1) e.preventDefault();
        else if (g.handled) e.preventDefault();
        return;
      }
      const res = stepFrom(dir);
      if (res === "step") {
        g.handled = true;
        e.preventDefault();
      } else if (res === "release") {
        g.releasing = true;
      } else if (res !== "none") {
        const { r, vh } = res;
        if (dir > 0 && r.top > BAR + 1 && r.top - e.deltaY <= BAR + 1) {
          e.preventDefault();
          g.handled = true;
          goTo(0);
        } else if (dir < 0 && r.bottom < vh - 1 && r.bottom - e.deltaY >= vh - 1) {
          e.preventDefault();
          g.handled = true;
          goTo(N - 1);
        }
      }
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (t?.getAttribute("role") === "tab") return;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      if (!down && !up) return;
      if (performance.now() < lockUntil.current) {
        const el = track.current?.getBoundingClientRect();
        if (el && el.top <= BAR + 1 && el.bottom >= innerHeight - 1) e.preventDefault();
        return;
      }
      if (stepFrom(down ? 1 : -1) === "step") e.preventDefault();
    };
    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("wheel", onWheel);
      removeEventListener("keydown", onKey);
    };
  }, [pinned, goTo]);

  const onDone = useCallback(() => setDemoDone(true), []);
  const { stage, target, pressing } = useDemo(m.beats, run, inView, onDone);

  const pick = (i: number) => (pinned ? goTo(i) : show(i, true));

  // The line under the chosen tab: it counts down the rest once the demo
  // has played, then moves to the next step.
  const counting = !still && demoDone && (pinned ? engaged && index < N - 1 : inView);
  const countdown = counting ? (
    <span
      aria-hidden="true"
      className="absolute inset-x-5 bottom-1.5 h-[2px] overflow-hidden rounded-full"
    >
      <span
        key={`${index}-${restart}-${run}`}
        className="tab-progress block h-full origin-left rounded-full bg-brand/60"
        style={{
          animationDuration: `${IDLE}s`,
        }}
        onAnimationEnd={() => (pinned ? goTo(index + 1) : show((index + 1) % N))}
      />
    </span>
  ) : null;

  const body = (
    <div
      ref={box}
      className={
        pinned ? "sticky top-16 flex h-[calc(100vh-64px)] flex-col justify-center pb-4" : undefined
      }
    >
      <h2 id="how-title" className="type-h2 text-center">
        <T en="One night, by the clock." hi="एक रात, घड़ी के साथ।" />
      </h2>
      <div className="mt-7">
        <Tabs index={index} pick={pick} progress={pinned ? progress : null} countdown={countdown} />
      </div>
      <div
        ref={panel}
        id="moment-panel"
        role="tabpanel"
        aria-labelledby={`moment-${m.id}`}
        onPointerDown={() => setRestart((r) => r + 1)}
        className="mt-8 grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-center gap-14 max-lg:grid-cols-1 max-lg:gap-8"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${m.id}-text`}
            initial={still ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={still ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="flex flex-col items-start"
          >
            <div className="flex items-center gap-5 max-sm:flex-col max-sm:items-start">
              <div className="h-[124px] w-[220px] shrink-0 overflow-hidden rounded-panel bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)]">
                <Vignette id={m.id} />
              </div>
              <div>
                <p className="type-label text-text-3">
                  <W w={m.role} />
                </p>
                <h3 className="type-title mt-1.5 max-w-[9.5em] text-balance">
                  <W w={m.title} />
                </h3>
              </div>
            </div>
            <p className="type-body mt-6 max-w-[46ch] text-text-2">
              <W w={m.body} />
            </p>
            <ul className="mt-6 flex flex-col gap-3">
              {m.points.map((pt) => {
                const done = stage >= pt.at;
                return (
                  <li key={pt.en} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`mt-px grid size-6 shrink-0 place-items-center rounded-full transition-[background-color,color,box-shadow,rotate,scale] duration-500 ease-out ${
                        done
                          ? "scale-100 rotate-[60deg] bg-brand-tint text-brand shadow-[var(--highlight),0_0_0_1px_var(--line),0_0_12px_-2px_var(--glow)]"
                          : "scale-90 rotate-0 text-line-strong"
                      }`}
                    >
                      <Snowflake size={18} />
                    </span>
                    <span
                      className={`type-body-sm transition-colors duration-300 ${done ? "text-text" : "text-text-2"}`}
                    >
                      <W w={pt} />
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <ServiceChips ids={m.services} />
              <Link
                href={m.link.href}
                className="group type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
              >
                <W w={m.link.w} />
                <Arrow />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
        {/* The window never leaves. Only its title and its screen change. */}
        <Window
          frameRef={frame}
          title={
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={m.id}
                className="inline-block"
                initial={still ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={still ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE }}
              >
                <W w={m.window} />
              </motion.span>
            </AnimatePresence>
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${m.id}-${run}`}
              className="h-full"
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={still ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <m.Mock stage={stage} />
            </motion.div>
          </AnimatePresence>
          {!still && <DemoCursor frame={frame} target={target} pressing={pressing} />}
        </Window>
      </div>
    </div>
  );

  if (!pinned) return <div ref={track}>{body}</div>;
  return (
    <div
      ref={track}
      className="relative"
      style={{ height: `calc(100vh - ${BAR}px + ${(N - 1) * STEP}vh)` }}
    >
      {body}
    </div>
  );
}
