"use client";

import type { ReactNode } from "react";
import { CONTAINER } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Arrow } from "@/components/Arrow";
import { PrimaryLink, SecondaryLink } from "@/components/Buttons";
import { Reveal } from "@/components/Reveal";
import { Snowflake } from "@/components/Snowflake";
import { IconTile, type IconName } from "@/components/icons/Icon";
import { CompactHead, PANEL } from "@/components/public/Head";
import { RoleRow } from "@/components/public/RoleRow";
import { SceneTile } from "@/components/public/Scenes";
import { ServiceChips } from "@/components/home/Services";
import { T, W } from "@/components/T";
import type { Tag } from "@/lib/api";
import type { Words } from "@/lib/lang";

// Each step of the night: when, a short title, the drawing and the sentence.
const STEPS: {
  at: string;
  title: Words;
  scene: string;
  services: string[];
  en: string;
  hi: string;
}[] = [
  {
    at: "18:00",
    title: { en: "The cold check", hi: "ठंड की जाँच" },
    scene: "cold",
    services: [],
    en: "The cold check reads Safdarjung and sets how hard tonight is. It never cancels the night.",
    hi: "ठंड की जाँच सफ़दरजंग का तापमान पढ़ती है और तय करती है कि रात कितनी कठिन है। यह रात को कभी रद्द नहीं करती।",
  },
  {
    at: "22:00",
    title: { en: "Stops are planned", hi: "स्टॉप तय होते हैं" },
    scene: "plan",
    services: ["location", "dynamodb"],
    en: "Code groups tonight's reports into stops and sends each to the nearest shelter with a free bed, by drive time.",
    hi: "कोड आज की सूचनाओं को स्टॉप में बाँटता है और हर स्टॉप को गाड़ी के समय से सबसे पास के खाली बिस्तर वाले आश्रय से जोड़ता है।",
  },
  {
    at: "22:30",
    title: { en: "Approve and brief", hi: "मंज़ूरी और ब्रीफ़िंग" },
    scene: "briefing",
    services: ["step-functions", "bedrock", "polly"],
    en: "The night officer approves the plan. Each van crew accepts its run and hears a Hindi briefing that code has checked.",
    hi: "रात के अफ़सर योजना मंज़ूर करते हैं। हर वैन क्रू अपना रन स्वीकार करती है और कोड से जाँची हुई हिंदी ब्रीफ़िंग सुनती है।",
  },
  {
    at: "23:00",
    title: { en: "At each stop", hi: "हर स्टॉप पर" },
    scene: "stop",
    services: ["step-functions"],
    en: "At each stop the crew marks picked up, refused with a blanket, or needs a doctor. Nobody is moved without a yes.",
    hi: "हर स्टॉप पर क्रू दर्ज करती है: गाड़ी में बैठाया, मना किया और कंबल दिया, या डॉक्टर चाहिए। हाँ के बिना कोई नहीं ले जाया जाता।",
  },
  {
    at: "23:40",
    title: { en: "A bed is confirmed", hi: "बिस्तर पक्का होता है" },
    scene: "bed",
    services: ["step-functions", "sns"],
    en: "The caretaker taps Bed given. Only then does the person count as sheltered. Silence reroutes the van, then escalates.",
    hi: "देखभालकर्ता बिस्तर दिया दबाते हैं। तभी वह व्यक्ति आश्रय में गिना जाता है। जवाब न आए तो वैन आगे भेजी जाती है, फिर मामला ऊपर जाता है।",
  },
  {
    at: "02:00",
    title: { en: "Revisit and close", hi: "दोबारा जाना और रात का अंत" },
    scene: "tally",
    services: ["step-functions", "s3"],
    en: "On severe nights the van goes back at 02:00 to everyone who said no. At 04:00 the night closes and the morning view is saved.",
    hi: "बहुत ठंडी रातों में वैन रात 2 बजे मना करने वालों के पास दोबारा जाती है। सुबह 4 बजे रात खत्म होती है और सुबह का नतीजा सेव होता है।",
  },
];

const DATA: { tag: Tag; icon: IconName; name: Words; en: string; hi: string }[] = [
  {
    tag: "REAL",
    icon: "shield",
    name: { en: "Real", hi: "असली" },
    en: "Shelters, capacity and past occupancy, from the Delhi shelter board's public pages, saved by the harvest.",
    hi: "आश्रय, क्षमता और पिछली भराई, दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों से, हार्वेस्ट द्वारा सेव।",
  },
  {
    tag: "LIVE",
    icon: "night",
    name: { en: "Live", hi: "लाइव" },
    en: "Tonight's temperature from Open-Meteo, free beds a caretaker set tonight, and reports filed tonight.",
    hi: "Open-Meteo से आज रात का तापमान, देखभालकर्ता के आज दर्ज खाली बिस्तर, और आज रात की सूचनाएँ।",
  },
  {
    tag: "ESTIMATE",
    icon: "timer",
    name: { en: "Estimate", hi: "अनुमान" },
    en: "Free beds before a caretaker sets them, and drive times from Amazon Location.",
    hi: "देखभालकर्ता के दर्ज करने से पहले के खाली बिस्तर, और Amazon Location से गाड़ी का समय।",
  },
  {
    tag: "AI WRITTEN",
    icon: "briefing",
    name: { en: "Written by a model", hi: "मॉडल ने लिखा" },
    en: "Only the crew briefing, written by Amazon Nova Micro and checked number by number by code.",
    hi: "सिर्फ़ क्रू की ब्रीफ़िंग, जिसे Amazon Nova Micro लिखता है और कोड हर संख्या जाँचता है।",
  },
  {
    tag: "SIMULATED",
    icon: "not-started",
    name: { en: "Simulated", hi: "सिम्युलेटेड" },
    en: "Every person, report and night in a simulated run. Those screens also carry a banner.",
    hi: "सिम्युलेटेड रन का हर व्यक्ति, हर सूचना और हर रात। उन स्क्रीन पर एक पट्टी भी रहती है।",
  },
];

const LIMITS = [
  {
    en: "Basera has no tie up with DUSIB or any government body. It uses their public pages as data only.",
    hi: "बसेरा का DUSIB या किसी सरकारी संस्था से कोई जुड़ाव नहीं है। यह उनके सार्वजनिक पेज सिर्फ़ आँकड़ों के लिए इस्तेमाल करता है।",
  },
  {
    en: "Needs a doctor shows 112 to call. Basera does not call anyone.",
    hi: "डॉक्टर चाहिए दबाने पर 112 दिखता है। बसेरा खुद किसी को कॉल नहीं करता।",
  },
  {
    en: "Free beds are an estimate until a caretaker sets tonight's number.",
    hi: "जब तक देखभालकर्ता आज की संख्या दर्ज न करें, खाली बिस्तर एक अनुमान हैं।",
  },
];

// The links under the band, so the whole page can be seen at a glance.
const NAV: { href: string; label: Words }[] = [
  { href: "#why", label: { en: "Why", hi: "क्यों" } },
  { href: "#night", label: { en: "The night", hi: "रात" } },
  { href: "#try", label: { en: "Try a role", hi: "भूमिका आज़माएँ" } },
  { href: "#data", label: { en: "The numbers", hi: "आँकड़े" } },
  { href: "#limits", label: { en: "Limits", hi: "सीमाएँ" } },
];

// A section with its heading on one line and its content under it.
function Section({
  id,
  labelId,
  title,
  sub,
  children,
}: {
  id?: string;
  labelId: string;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelId} className="mt-16 scroll-mt-24 max-sm:mt-12">
      <Reveal>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id={labelId} className="type-title">
            {title}
          </h2>
          {sub && <p className="type-body-sm text-text-2">{sub}</p>}
        </div>
        <div className="mt-5">{children}</div>
      </Reveal>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <CompactHead
          title={<T en="How Basera works" hi="बसेरा कैसे काम करता है" />}
          lead={
            <T
              en="Basera gets people sleeping outside on cold Delhi nights into a free shelter bed. It counts someone as sheltered only when the shelter's caretaker confirms the bed."
              hi="बसेरा दिल्ली की ठंडी रातों में बाहर सो रहे लोगों को आश्रय के खाली बिस्तर तक पहुँचाता है। कोई तभी आश्रय में गिना जाता है जब आश्रय के देखभालकर्ता बिस्तर पक्का करते हैं।"
            />
          }
        />
        <div className={CONTAINER}>
          <nav aria-label="On this page" className="mt-6 flex overflow-x-auto pb-1">
            <div className="mx-auto inline-flex rounded-full bg-surface-sunken p-1.5 shadow-[inset_0_1px_2px_rgba(16,42,68,0.08),0_0_0_1px_var(--line)]">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  className="type-label flex h-9 shrink-0 items-center rounded-full px-4 whitespace-nowrap text-text-2 transition-[background-color,color,box-shadow] duration-200 hover:bg-surface hover:text-text hover:shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)]"
                >
                  <W w={n.label} />
                </a>
              ))}
            </div>
          </nav>

          <section id="why" aria-labelledby="why-label" className="mt-8 scroll-mt-24">
            <Reveal>
              <div
                className={`${PANEL} grid grid-cols-[320px_minmax(0,1fr)] items-center gap-8 p-4 pr-8 max-md:grid-cols-1 max-md:gap-4 max-md:p-4`}
              >
                <SceneTile id="report" className="aspect-[16/9] w-full" />
                <div className="max-md:px-1 max-md:pb-1">
                  <h2 id="why-label" className="type-title">
                    <T en="Why Basera exists" hi="बसेरा क्यों है" />
                  </h2>
                  <p className="type-body mt-2 max-w-[44em] text-text-2">
                    <T
                      en="Delhi has 382 night shelters and more than 20,000 beds, yet people still sleep outside on the coldest nights. The beds exist. What is missing is a fast, honest way to get one person to one free bed before the cold does."
                      hi="दिल्ली में 382 रैन बसेरे और 20,000 से ज़्यादा बिस्तर हैं, फिर भी सबसे ठंडी रातों में लोग बाहर सोते हैं। बिस्तर मौजूद हैं। कमी है एक तेज़ और सच्चे तरीके की, जो ठंड से पहले एक इंसान को एक खाली बिस्तर तक पहुँचाए।"
                    />
                  </p>
                </div>
              </div>
            </Reveal>
          </section>

          <Section
            id="night"
            labelId="night-label"
            title={<T en="How a night runs" hi="एक रात कैसे चलती है" />}
            sub={<T en="From 22:00 to 04:00, every night." hi="रात 10 बजे से सुबह 4 बजे तक, हर रात।" />}
          >
            <ol className="grid grid-cols-2 gap-5 max-lg:grid-cols-1">
              {STEPS.map((s) => (
                <li
                  key={s.at}
                  className={`${PANEL} grid grid-cols-[256px_minmax(0,1fr)] grid-rows-[auto_1fr] gap-x-5 p-4 max-sm:grid-cols-[132px_minmax(0,1fr)] max-sm:gap-x-3`}
                >
                  <SceneTile
                    id={s.scene}
                    className="aspect-[16/9] w-full self-start sm:row-span-2"
                  />
                  <div className="flex min-w-0 flex-col max-sm:justify-center">
                    <span className="type-label inline-flex h-6 items-center self-start rounded-full bg-brand-tint px-2.5 text-brand tabular-nums">
                      {s.at}
                    </span>
                    <h3 className="type-heading mt-2">
                      <W w={s.title} />
                    </h3>
                  </div>
                  <div className="flex min-w-0 flex-col max-sm:col-span-2 max-sm:mt-3">
                    <p className="type-body-sm mt-1 text-text-2 max-sm:mt-0">
                      <T en={s.en} hi={s.hi} />
                    </p>
                    {s.services.length > 0 && (
                      <span className="mt-auto pt-3">
                        <ServiceChips ids={s.services} />
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section
            id="try"
            labelId="try-label"
            title={<T en="Try every role" hi="हर भूमिका आज़माएँ" />}
            sub={
              <T
                en="Each screen opens with a ready made account. Nothing to type."
                hi="हर स्क्रीन एक तैयार खाते से खुलती है। कुछ टाइप नहीं करना।"
              />
            }
          >
            <RoleRow />
          </Section>

          <Section
            id="data"
            labelId="data-label"
            title={<T en="Where the numbers come from" hi="आँकड़े कहाँ से आते हैं" />}
            sub={
              <T
                en="Code decides every number. Each one comes from one of these five sources."
                hi="हर संख्या कोड तय करता है। हर संख्या इन पाँच में से एक स्रोत से आती है।"
              />
            }
          >
            <dl className="grid grid-cols-6 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
              {DATA.map((d, i) => (
                <div
                  key={d.tag}
                  className={`${PANEL} flex flex-col gap-3 p-5 ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}
                >
                  <dt className="type-heading flex items-center gap-3">
                    <IconTile name={d.icon} />
                    <W w={d.name} />
                  </dt>
                  <dd className="type-body-sm text-text-2">
                    <T en={d.en} hi={d.hi} />
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section
            id="limits"
            labelId="limits-label"
            title={<T en="Limits, said plainly" hi="सीमाएँ, साफ़ शब्दों में" />}
          >
            <ul className={`${PANEL} grid grid-cols-3 gap-x-8 gap-y-4 p-5 max-md:grid-cols-1`}>
              {LIMITS.map((l) => (
                <li key={l.en} className="type-body-sm flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-px grid size-6 shrink-0 rotate-[60deg] place-items-center rounded-full bg-brand-tint text-brand shadow-[var(--highlight),0_0_0_1px_var(--line),0_0_12px_-2px_var(--glow)]"
                  >
                    <Snowflake size={18} />
                  </span>
                  <span>
                    <T en={l.en} hi={l.hi} />
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Reveal className="mt-16 max-sm:mt-12">
            <section
              aria-labelledby="closing-label"
              className={`${PANEL} flex flex-wrap items-center justify-between gap-6 p-6 max-sm:p-5`}
            >
              <h2 id="closing-label" className="type-title">
                <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
              </h2>
              <div className="flex flex-wrap gap-3">
                <PrimaryLink href="/report">
                  <T fixed en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
                  <Arrow />
                </PrimaryLink>
                <SecondaryLink href="/tonight">
                  <T en="Free beds tonight" hi="आज रात के खाली बिस्तर" />
                </SecondaryLink>
              </div>
            </section>
          </Reveal>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
