"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { Words } from "@/lib/lang";
import { Arrow } from "../Arrow";
import { T, W } from "../T";
import { ServiceChips } from "./Services";
import { DemoCursor, demoLength, useDemo, type Beat } from "./Demo";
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

// One step of the trail beside each demo. state is the real name, from the
// state machine or the service, and at is the demo stage that reaches it.
interface Step {
  state: string;
  line: Words;
  at: number;
  alt?: boolean;
}

interface Moment {
  id: Key;
  at: string;
  tab: Words;
  role: Words;
  title: Words;
  body: Words;
  trail: Step[];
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
    trail: [
      {
        state: "Pin",
        at: 1,
        line: {
          en: "The exact spot goes only to the crew sent there",
          hi: "सही जगह सिर्फ़ वहाँ भेजी गई क्रू को",
        },
      },
      {
        state: "Count",
        at: 2,
        line: {
          en: "How many people, nothing else about them",
          hi: "कितने लोग, उनके बारे में और कुछ नहीं",
        },
      },
      {
        state: "Landmark",
        at: 3,
        line: { en: "A note of 80 characters at most", hi: "ज़्यादा से ज़्यादा 80 अक्षरों का नोट" },
      },
      {
        state: "DynamoDB",
        at: 4,
        line: {
          en: "Saved with a 48 hour TTL. Public views round the spot to about 1 km",
          hi: "48 घंटे के TTL के साथ। सार्वजनिक जगहों पर लगभग 1 किमी तक गोल",
        },
      },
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
    trail: [
      {
        state: "Route",
        at: 1,
        line: {
          en: "Amazon Location works out the drive time to every free bed",
          hi: "Amazon Location हर खाली बिस्तर तक गाड़ी का समय निकालता है",
        },
      },
      {
        state: "OfficerApproval",
        at: 2,
        line: {
          en: "Waits for the officer for up to 20 minutes, then asks again",
          hi: "अफ़सर का 20 मिनट तक इंतज़ार, फिर दोबारा पूछता है",
        },
      },
      {
        state: "Vans",
        at: 3,
        line: {
          en: "A Map state runs every van, and inside it every stop",
          hi: "एक Map स्टेट हर वैन चलाता है, और उसके अंदर हर स्टॉप",
        },
      },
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
    trail: [
      {
        state: "CrewAccept",
        at: 1,
        line: {
          en: "The crew has 10 minutes, then the run is reassigned",
          hi: "क्रू के पास 10 मिनट, फिर रन किसी और को",
        },
      },
      {
        state: "Briefing",
        at: 2,
        line: {
          en: "Nova Micro on Bedrock writes from tonight's facts only",
          hi: "Bedrock पर Nova Micro सिर्फ़ आज रात के तथ्यों से लिखता है",
        },
      },
      {
        state: "check.ts",
        at: 3,
        line: {
          en: "One wrong number and the fixed template plays instead",
          hi: "एक भी गलत संख्या तो तय टेम्पलेट चलता है",
        },
      },
      {
        state: "Polly",
        at: 4,
        line: { en: "The Kajal voice reads it aloud in Hindi", hi: "काजल की आवाज़ हिंदी में पढ़ती है" },
      },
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
    trail: [
      {
        state: "CrewAtStop",
        at: 1,
        line: {
          en: "The crew marks picked up, which is not sheltered",
          hi: "क्रू गाड़ी में बैठाना दर्ज करती है, जो आश्रय नहीं",
        },
      },
      {
        state: "CaretakerConfirm",
        at: 1,
        line: {
          en: "Waits up to 45 minutes for the caretaker's tap",
          hi: "देखभालकर्ता के टैप का 45 मिनट तक इंतज़ार",
        },
      },
      {
        state: "StopDone",
        at: 2,
        line: {
          en: "Bed given. Now, and only now, it counts",
          hi: "बिस्तर दिया। अब, और सिर्फ़ अब, गिना गया",
        },
      },
      {
        state: "Reroute",
        at: 99,
        alt: true,
        line: {
          en: "No tap in time: the next nearest free bed, then an SNS email to the officer",
          hi: "समय पर टैप नहीं: अगला खाली बिस्तर, फिर अफ़सर को SNS ईमेल",
        },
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
    trail: [
      {
        state: "WaitUntil0200",
        at: 1,
        line: {
          en: "Anyone who said no gets a second visit at 02:00",
          hi: "जिसने मना किया, उसके पास 02:00 बजे दोबारा",
        },
      },
      {
        state: "Tally",
        at: 2,
        line: { en: "At 04:00 code counts the whole night", hi: "04:00 बजे कोड पूरी रात गिनता है" },
      },
      {
        state: "Medical",
        at: 3,
        line: {
          en: "A medical handoff is never counted as sheltered",
          hi: "मेडिकल हैंडऑफ़ कभी आश्रय में नहीं गिना जाता",
        },
      },
    ],
    services: ["step-functions", "s3"],
    link: { href: "/night", w: { en: "Watch a night replay", hi: "एक रात का रीप्ले देखें" } },
    window: { en: "Morning view", hi: "सुबह का हाल" },
    beats: TALLY_BEATS,
    Mock: TallyMock,
  },
];

const HOLD_END = 1200;

// The steps behind the demo, each lighting up as the demo reaches it.
function Trail({ steps, stage }: { steps: Step[]; stage: number }) {
  return (
    <ol className="relative mt-7 flex flex-col">
      {steps.map((st, i) => {
        const reached = !st.alt && stage >= st.at;
        const current =
          reached && (i === steps.length - 1 || stage < steps[i + 1]!.at || steps[i + 1]!.alt);
        return (
          <li key={st.state} className="relative flex gap-4 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span aria-hidden="true" className="absolute top-5 bottom-0 left-[7px] w-px bg-line">
                <motion.span
                  className="absolute inset-x-0 top-0 bg-brand"
                  initial={false}
                  animate={{
                    height: stage >= (steps[i + 1]!.alt ? 99 : steps[i + 1]!.at) ? "100%" : "0%",
                  }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            )}
            <span
              aria-hidden="true"
              className={`relative mt-1 grid size-[15px] shrink-0 place-items-center rounded-full transition-colors duration-300 ${
                st.alt
                  ? "border border-dashed border-line-strong"
                  : reached
                    ? "bg-brand"
                    : "border border-line-strong bg-surface"
              }`}
            >
              {current && <span className="live-dot absolute inset-0 rounded-full bg-brand" />}
              {reached && <span className="size-[5px] rounded-full bg-surface" />}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span
                className={`font-mono text-[12px] leading-4 transition-colors duration-300 ${
                  reached ? "text-text" : "text-text-3"
                }`}
              >
                {st.state}
              </span>
              <span
                className={`type-body-sm transition-colors duration-300 ${
                  reached ? "text-text-2" : "text-text-3"
                }`}
              >
                <W w={st.line} />
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// Scroll, in svh, that each step takes while the section is pinned.
const STEP = 75;
const N = MOMENTS.length;

// Pinning needs room for the whole panel: a wide and tall enough screen.
function usePinned() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = matchMedia("(min-width: 1024px) and (min-height: 700px)");
    const set = () => setOn(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);
  return on;
}

// One night told by the clock. On a wide screen the section pins and the
// scroll moves through the five steps, each settling into place and playing
// its screen with a cursor. On a phone the tabs move on by themselves and a
// tap plays any step again.
export function HowItWorks() {
  const still = useReducedMotion();
  const pinned = usePinned() && !still;
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [auto, setAuto] = useState(true);
  const track = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(box, { amount: 0.4 });
  const m = MOMENTS[index]!;

  const current = useRef(0);
  const go = useCallback((i: number) => {
    if (i === current.current) return;
    current.current = i;
    setIndex(i);
    setRun((r) => r + 1);
  }, []);

  // While pinned, the scroll picks the step.
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 64px", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (pinned) go(Math.min(N - 1, Math.max(0, Math.floor(p * N))));
  });
  const within = useTransform(scrollYProgress, (p) =>
    Math.min(1, Math.max(0, p * N - current.current)),
  );

  // Off the pin, the tabs move on after a short rest, unless a tap took over.
  const autoRef = useRef(auto);
  autoRef.current = auto && !pinned;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const next = useCallback(() => {
    if (!autoRef.current) return;
    timer.current = setTimeout(() => {
      if (!autoRef.current) return;
      const i = (current.current + 1) % N;
      current.current = i;
      setIndex(i);
      setRun((r) => r + 1);
    }, HOLD_END);
  }, []);
  const { stage, target, pressing } = useDemo(m.beats, run, inView, next);
  const length = demoLength(m.beats) + HOLD_END;

  const pick = (i: number) => {
    clearTimeout(timer.current);
    const el = track.current;
    if (pinned && el) {
      const top = el.getBoundingClientRect().top + scrollY - 64;
      const span = el.offsetHeight - (innerHeight - 64);
      scrollTo({ top: top + ((i + 0.5) / N) * span, behavior: "smooth" });
      return;
    }
    setAuto(false);
    current.current = i;
    setIndex(i);
    setRun((r) => r + 1);
  };
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = (index + d + N) % N;
    pick(i);
    tabs.current[i]?.focus();
  };

  const fade = still
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
      };

  const body = (
    <div
      ref={box}
      className={
        pinned ? "sticky top-16 flex h-[calc(100svh-64px)] flex-col justify-center" : undefined
      }
    >
      <h2 id="how-title" className="type-h2 text-center">
        <T en="One night, by the clock." hi="एक रात, घड़ी के साथ।" />
      </h2>
      <div className="mt-8 flex justify-center overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="One night"
          onKeyDown={onKey}
          className="inline-flex gap-1 rounded-panel bg-surface-sunken p-1 max-sm:w-full"
        >
          {MOMENTS.map((x, i) => {
            const on = i === index;
            return (
              <button
                key={x.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`moment-${x.id}`}
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                className={`relative flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-control px-4 transition-colors duration-200 max-sm:px-3 ${
                  on ? "text-text" : "text-text-2 hover:text-text"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="moment-thumb"
                    className="absolute inset-0 rounded-control bg-surface shadow-[0_1px_2px_rgba(13,19,24,0.08),0_0_0_1px_var(--line)]"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="type-mono relative text-text-3 max-sm:hidden">{x.at}</span>
                <span className="type-label relative">
                  <T fixed en={x.tab.en} hi={x.tab.hi} />
                </span>
                {on && pinned && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-[2px] origin-left rounded-full bg-brand"
                    style={{ scaleX: within }}
                  />
                )}
                {on && !pinned && auto && inView && !still && (
                  <motion.span
                    key={`${run}-${index}`}
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-[2px] origin-left rounded-full bg-brand"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: length / 1000, ease: "linear" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div
        role="tabpanel"
        aria-labelledby={`moment-${m.id}`}
        className="mt-8 grid grid-cols-[5fr_7fr] items-center gap-14 max-lg:grid-cols-1 max-lg:gap-8"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${m.id}-text`} {...fade} className="flex flex-col items-start">
            <p className="type-label text-text-3">
              <W w={m.role} />
            </p>
            <h3 className="type-title mt-2">
              <W w={m.title} />
            </h3>
            <p className="type-body mt-3 text-text-2">
              <W w={m.body} />
            </p>
            <Trail steps={m.trail} stage={stage} />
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
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${m.id}-mock`} {...fade}>
            <Window title={<W w={m.window} />} frameRef={frame}>
              <m.Mock key={run} stage={stage} />
              {!still && <DemoCursor frame={frame} target={target} pressing={pressing} />}
            </Window>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );

  if (!pinned) return <div ref={track}>{body}</div>;
  return (
    <div
      ref={track}
      className="relative"
      style={{ height: `calc(100svh - 64px + ${N * STEP}svh)` }}
    >
      {/* One resting point per step, so the scroll settles on each. */}
      {MOMENTS.map((x, i) => (
        <span
          key={x.id}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 size-px snap-start"
          style={{ top: `${(i + 0.5) * STEP}svh` }}
        />
      ))}
      {body}
    </div>
  );
}
