"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Words } from "@/lib/lang";
import { IconTile, type IconName } from "../icons/Icon";
import { Segmented } from "../Segmented";
import { Arrow } from "../Arrow";
import { T, W } from "../T";
import { ServiceChips } from "./Services";
import { BriefingMock, CaretakerMock, PlanMock, ReportMock, TallyMock, Window } from "./Mocks";

type Key = "report" | "plan" | "briefing" | "bed" | "tally";

interface Moment {
  id: Key;
  at: string;
  tab: Words;
  role: Words;
  title: Words;
  body: Words;
  rows: { icon: IconName; title: Words; line: Words }[];
  services: string[];
  link: { href: string; w: Words };
  window: Words;
  Mock: ComponentType;
}

const MOMENTS: Moment[] = [
  {
    id: "report",
    at: "21:40",
    tab: { en: "Report", hi: "सूचना" },
    role: { en: "Passerby", hi: "राहगीर" },
    title: { en: "Share a pin, not a photo.", hi: "पिन भेजिए, फ़ोटो नहीं।" },
    body: {
      en: "A spot, a head count and a landmark note of up to 80 characters. Nearby pins become one stop.",
      hi: "एक जगह, लोगों की गिनती और 80 अक्षरों तक का पहचान नोट। पास की पिनें एक स्टॉप बन जाती हैं।",
    },
    rows: [
      {
        icon: "no-photo",
        title: { en: "No photos, no names", hi: "न फ़ोटो, न नाम" },
        line: {
          en: "Not for people outside, not for caretakers.",
          hi: "न बाहर सोने वालों का, न देखभालकर्ताओं का।",
        },
      },
      {
        icon: "pin-rounded",
        title: { en: "Exact spot for one crew", hi: "सही जगह सिर्फ़ एक क्रू को" },
        line: {
          en: "Everyone else sees it rounded to about 1 km.",
          hi: "बाकी सबको लगभग 1 किमी तक गोल करके दिखती है।",
        },
      },
      {
        icon: "gone-48h",
        title: { en: "Gone in 48 hours", hi: "48 घंटे में मिट जाती है" },
        line: { en: "Every report deletes itself.", hi: "हर सूचना अपने आप मिट जाती है।" },
      },
    ],
    services: ["dynamodb"],
    link: { href: "/report", w: { en: "Share a location", hi: "जगह बताइए" } },
    window: { en: "Share a location", hi: "जगह बताइए" },
    Mock: ReportMock,
  },
  {
    id: "plan",
    at: "22:00",
    tab: { en: "Plan", hi: "योजना" },
    role: { en: "Night officer", hi: "रात के अफ़सर" },
    title: { en: "Code plans, the officer approves.", hi: "कोड योजना बनाता है, अफ़सर मंज़ूरी देता है।" },
    body: {
      en: "At 22:00 code groups the pins, finds the nearest free bed by drive time and drafts each van's stops. Nothing moves until the officer approves.",
      hi: "रात 22:00 बजे कोड पिनों को जोड़ता है, गाड़ी के समय से सबसे पास का खाली बिस्तर ढूँढता है और हर वैन के स्टॉप तय करता है। अफ़सर की मंज़ूरी के बिना कुछ नहीं चलता।",
    },
    rows: [
      {
        icon: "plan",
        title: { en: "Drive times, not straight lines", hi: "सीधी रेखा नहीं, गाड़ी का समय" },
        line: {
          en: "Each stop gets the nearest free bed by road.",
          hi: "हर स्टॉप को सड़क से सबसे पास का खाली बिस्तर।",
        },
      },
      {
        icon: "officer",
        title: { en: "One approval per night", hi: "हर रात एक मंज़ूरी" },
        line: {
          en: "A person signs off before any van moves.",
          hi: "किसी वैन के चलने से पहले एक इंसान मंज़ूरी देता है।",
        },
      },
      {
        icon: "timer",
        title: { en: "Every wait has a timeout", hi: "हर इंतज़ार की समय सीमा" },
        line: { en: "No step can hang the night.", hi: "कोई कदम रात को रोक नहीं सकता।" },
      },
    ],
    services: ["location", "step-functions"],
    link: { href: "/about#night", w: { en: "How a night runs", hi: "एक रात कैसे चलती है" } },
    window: { en: "Control room", hi: "कंट्रोल रूम" },
    Mock: PlanMock,
  },
  {
    id: "briefing",
    at: "22:30",
    tab: { en: "Briefing", hi: "ब्रीफ़िंग" },
    role: { en: "Van crew", hi: "वैन क्रू" },
    title: { en: "A Hindi briefing, checked by code.", hi: "हिंदी ब्रीफ़िंग, कोड से जाँची हुई।" },
    body: {
      en: "Nova Micro writes it and Polly reads it aloud. Code checks every number against the plan. If one differs, a fixed template plays instead.",
      hi: "मॉडल लिखता है और आवाज़ पढ़कर सुनाती है। कोड हर संख्या को योजना से मिलाता है। एक भी अलग हो तो तय टेम्पलेट चलता है।",
    },
    rows: [
      {
        icon: "briefing",
        title: { en: "Written from tonight's facts", hi: "आज रात के तथ्यों से लिखी" },
        line: {
          en: "The model only writes. It never decides.",
          hi: "मॉडल सिर्फ़ लिखता है, फ़ैसला नहीं करता।",
        },
      },
      {
        icon: "bedrock-check",
        title: { en: "Every number checked", hi: "हर संख्या जाँची" },
        line: {
          en: "Try the Caught view to see a wrong one stopped.",
          hi: "पकड़ा देखिए, गलत संख्या कैसे रुकती है।",
        },
      },
      {
        icon: "speaker",
        title: { en: "Heard, not read", hi: "पढ़नी नहीं, सुननी है" },
        line: { en: "The crew listens while driving.", hi: "क्रू गाड़ी चलाते हुए सुनती है।" },
      },
    ],
    services: ["bedrock", "polly"],
    link: { href: "/about#night", w: { en: "How the check works", hi: "जाँच कैसे होती है" } },
    window: { en: "Van crew", hi: "वैन क्रू" },
    Mock: BriefingMock,
  },
  {
    id: "bed",
    at: "23:40",
    tab: { en: "Bed given", hi: "बिस्तर दिया" },
    role: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    title: { en: "One tap means one bed.", hi: "एक टैप, एक बिस्तर।" },
    body: {
      en: "Picked up is not sheltered. Only the caretaker's tap counts. If nobody answers in 45 minutes, the van is rerouted, then the officer gets an email.",
      hi: "गाड़ी में बैठना आश्रय नहीं है। सिर्फ़ देखभालकर्ता का टैप गिना जाता है। 45 मिनट में जवाब न मिले तो वैन दूसरी जगह भेजी जाती है, फिर अफ़सर को ईमेल जाता है।",
    },
    rows: [
      {
        icon: "sheltered",
        title: { en: "Only the tap counts", hi: "सिर्फ़ टैप गिना जाता है" },
        line: {
          en: "Nobody is sheltered until a caretaker says so.",
          hi: "देखभालकर्ता के कहे बिना कोई आश्रय में नहीं।",
        },
      },
      {
        icon: "reroute",
        title: { en: "Silence reroutes the van", hi: "चुप्पी पर वैन आगे जाती है" },
        line: {
          en: "The next nearest free bed, worked out again.",
          hi: "अगला सबसे पास का खाली बिस्तर, फिर से निकाला गया।",
        },
      },
      {
        icon: "escalate",
        title: { en: "Then the officer hears", hi: "फिर अफ़सर को खबर" },
        line: { en: "An email, so no stop is forgotten.", hi: "एक ईमेल, ताकि कोई स्टॉप छूटे नहीं।" },
      },
    ],
    services: ["step-functions", "sns"],
    link: {
      href: "/about#night",
      w: { en: "What happens on a timeout", hi: "समय सीमा पर क्या होता है" },
    },
    window: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    Mock: CaretakerMock,
  },
  {
    id: "tally",
    at: "04:00",
    tab: { en: "Tally", hi: "गिनती" },
    role: { en: "Morning", hi: "सुबह" },
    title: { en: "An honest morning count.", hi: "सुबह की सच्ची गिनती।" },
    body: {
      en: "At 02:00 the crew revisits anyone who said no. At 04:00 the night closes. A medical handoff is never counted as sheltered.",
      hi: "रात 02:00 बजे क्रू उन लोगों के पास फिर जाता है जिन्होंने मना किया था। सुबह 04:00 बजे रात बंद होती है। मेडिकल हैंडऑफ़ को कभी आश्रय में नहीं गिना जाता।",
    },
    rows: [
      {
        icon: "revisit",
        title: { en: "02:00 revisit", hi: "02:00 बजे दोबारा" },
        line: { en: "A second chance on the coldest hours.", hi: "सबसे ठंडे घंटों में दूसरा मौका।" },
      },
      {
        icon: "tally",
        title: { en: "04:00 close", hi: "04:00 बजे बंद" },
        line: { en: "The night always runs to the end.", hi: "रात हमेशा आखिर तक चलती है।" },
      },
      {
        icon: "medical",
        title: { en: "Medical stays separate", hi: "मेडिकल अलग रहता है" },
        line: {
          en: "A doctor visit is care, not a bed.",
          hi: "डॉक्टर के पास जाना देखभाल है, बिस्तर नहीं।",
        },
      },
    ],
    services: ["step-functions", "s3"],
    link: { href: "/night", w: { en: "Watch a night replay", hi: "एक रात का रीप्ले देखें" } },
    window: { en: "Morning view", hi: "सुबह का हाल" },
    Mock: TallyMock,
  },
];

// One night told by the clock: five tabs, a still picture of each screen.
export function HowItWorks() {
  const [key, setKey] = useState<Key>("report");
  const still = useReducedMotion();
  // /#privacy opens the first tab, which is the privacy story.
  useEffect(() => {
    if (location.hash === "#privacy") setKey("report");
  }, []);
  const m = MOMENTS.find((x) => x.id === key)!;
  const fade = still
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -4 },
        transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div>
      <div className="flex justify-center overflow-x-auto pb-1">
        <Segmented
          tabs
          label="One night"
          value={key}
          onChange={setKey}
          className="max-sm:w-full"
          items={MOMENTS.map((x) => ({
            id: x.id,
            label: (
              <span className="inline-flex items-center gap-2">
                <span className="type-mono text-text-3 max-sm:hidden">{x.at}</span>
                <T fixed en={x.tab.en} hi={x.tab.hi} />
              </span>
            ),
          }))}
        />
      </div>
      <div
        role="tabpanel"
        aria-label={m.tab.en}
        className="mt-8 grid min-h-[460px] grid-cols-[5fr_7fr] items-center gap-12 max-lg:grid-cols-1"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${m.id}-text`} {...fade} className="flex flex-col items-start">
            <p className="eyebrow">
              <span className="type-mono normal-case tracking-normal">{m.at}</span>
              <span>
                <W w={m.role} />
              </span>
            </p>
            <h3 className="type-title mt-4">
              <W w={m.title} />
            </h3>
            <p className="type-body mt-3 text-text-2">
              <W w={m.body} />
            </p>
            <ul className="mt-6 flex flex-col gap-4">
              {m.rows.map((r) => (
                <li key={r.icon} className="flex items-start gap-3.5">
                  <IconTile name={r.icon} />
                  <span className="flex flex-col">
                    <span className="type-heading">
                      <W w={r.title} />
                    </span>
                    <span className="type-body-sm text-text-2">
                      <W w={r.line} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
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
            <Window title={<W w={m.window} />}>
              <m.Mock />
            </Window>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
