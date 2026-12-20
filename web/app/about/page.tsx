"use client";

import { DataTag } from "@/components/DataTag";
import type { ReactNode } from "react";
import { CONTAINER } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Arrow } from "@/components/Arrow";
import { PrimaryLink, SecondaryLink } from "@/components/Buttons";
import { Reveal } from "@/components/Reveal";
import { PANEL } from "@/components/public/Head";
import { BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";
import { SceneTile } from "@/components/public/Scenes";
import { T, W } from "@/components/T";
import type { Words } from "@/lib/lang";

// Each step of the night: when, a short title, the drawing and the sentence.
const STEPS: {
  at: string;
  title: Words;
  scene: string;
  en: string;
  hi: string;
}[] = [
  {
    at: "18:00",
    title: { en: "The cold check", hi: "ठंड की जाँच" },
    scene: "cold",
    en: "The cold check reads Safdarjung and sets how hard tonight is. It never cancels the night.",
    hi: "ठंड की जाँच सफ़दरजंग का तापमान पढ़ती है और तय करती है कि रात कितनी कठिन है। यह रात को कभी रद्द नहीं करती।",
  },
  {
    at: "22:00",
    title: { en: "Stops are planned", hi: "स्टॉप तय होते हैं" },
    scene: "plan",
    en: "Code groups tonight's reports into stops and sends each to the nearest shelter with a free bed, by drive time.",
    hi: "कोड आज की सूचनाओं को स्टॉप में बाँटता है और हर स्टॉप को गाड़ी के समय से सबसे पास के खाली बिस्तर वाले आश्रय से जोड़ता है।",
  },
  {
    at: "22:30",
    title: { en: "Approve and brief", hi: "मंज़ूरी और ब्रीफ़िंग" },
    scene: "briefing",
    en: "The night officer approves the plan. Each van crew accepts its run and hears a Hindi briefing that code has checked.",
    hi: "रात के अफ़सर योजना मंज़ूर करते हैं। हर वैन क्रू अपना रन स्वीकार करती है और कोड से जाँची हुई हिंदी ब्रीफ़िंग सुनती है।",
  },
  {
    at: "23:00",
    title: { en: "At each stop", hi: "हर स्टॉप पर" },
    scene: "stop",
    en: "At each stop the crew marks picked up, refused with a blanket, or needs a doctor. Nobody is moved without a yes.",
    hi: "हर स्टॉप पर क्रू दर्ज करती है: गाड़ी में बैठाया, मना किया और कंबल दिया, या डॉक्टर चाहिए। हाँ के बिना कोई नहीं ले जाया जाता।",
  },
  {
    at: "23:40",
    title: { en: "Dropped at the shelter", hi: "आश्रय पहुँचाया" },
    scene: "bed",
    en: "At the shelter the crew taps Dropped at shelter, which takes one of the free beds the shelter set tonight. Only then does the person count as sheltered. A full shelter or no answer sends the van on, then escalates.",
    hi: "आश्रय पर क्रू आश्रय पहुँचाया दबाती है, जिससे आश्रय के आज रात के खाली बिस्तरों में से एक लगता है। तभी वह व्यक्ति आश्रय में गिना जाता है। आश्रय भरा हो या जवाब न आए तो वैन आगे भेजी जाती है, फिर मामला ऊपर जाता है।",
  },
  {
    at: "02:00",
    title: { en: "Revisit and close", hi: "दोबारा जाना और रात का अंत" },
    scene: "tally",
    en: "On severe nights the van goes back at 02:00 to everyone who said no. At 04:00 the night closes and the morning view is saved.",
    hi: "बहुत ठंडी रातों में वैन रात 2 बजे मना करने वालों के पास दोबारा जाती है। सुबह 4 बजे रात खत्म होती है और सुबह का नतीजा सेव होता है।",
  },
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
        <div
          className={`${CONTAINER} grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-center gap-x-16 gap-y-8 pt-10 max-lg:grid-cols-1 max-sm:pt-5`}
        >
          <div id="why" className="min-w-0 scroll-mt-24">
            <h1 className="type-h2 font-[300] tracking-[-0.03em]">
              <T en="How Basera works" hi="बसेरा कैसे काम करता है" />
            </h1>
            <p className="type-lead mt-3 max-w-[34em] text-text-2">
              <T
                en="Basera gets people sleeping outside on cold Delhi nights into a free shelter bed. It counts someone as sheltered only when their crew drops them at the shelter."
                hi="बसेरा दिल्ली की ठंडी रातों में बाहर सो रहे लोगों को आश्रय के खाली बिस्तर तक पहुँचाता है। कोई तभी आश्रय में गिना जाता है जब उसकी क्रू उसे आश्रय पहुँचा देती है।"
              />
            </p>
            <div className="mt-8 border-t border-line pt-6">
              <h2 id="why-label" className="type-title">
                <T en="Why Basera exists" hi="बसेरा क्यों है" />
              </h2>
              <p className="type-body mt-2 max-w-[38em] text-text-2">
                <T
                  en="Delhi has 383 night shelters and 20,900 beds, yet people still sleep outside on the coldest nights. The beds exist. What is missing is a fast, honest way to get one person to one free bed before the cold does."
                  hi="दिल्ली में 383 रैन बसेरे और 20,900 बिस्तर हैं, फिर भी सबसे ठंडी रातों में लोग बाहर सोते हैं। बिस्तर मौजूद हैं। कमी है एक तेज़ और सच्चे तरीके की, जो ठंड से पहले एक इंसान को एक खाली बिस्तर तक पहुँचाए।"
                />
                <DataTag
                  tag="REAL"
                  source={{
                    en: "Counted from the public shelter board pages saved on 17 December 2026.",
                    hi: "17 दिसंबर 2026 को सहेजे गए सार्वजनिक रैन बसेरा बोर्ड के पन्नों से गिना गया।",
                  }}
                />
              </p>
            </div>
          </div>
          <Reveal>
            <div className={`${PANEL} p-4`}>
              <SceneTile id="report" className="aspect-[16/10] w-full" />
              <dl className="mt-4 grid grid-cols-2 divide-x divide-line border-t border-line pt-4">
                <div className="px-2">
                  <dd className="type-title tabular-nums">{SHELTER_COUNT}</dd>
                  <dt className="type-caption text-text-2">
                    <T en="night shelters" hi="रैन बसेरे" />
                  </dt>
                </div>
                <div className="px-5">
                  <dd className="type-title tabular-nums">{BED_COUNT.toLocaleString("en-IN")}</dd>
                  <dt className="type-caption text-text-2">
                    <T en="beds" hi="बिस्तर" />
                  </dt>
                </div>
              </dl>
            </div>
          </Reveal>
        </div>
        <div className={CONTAINER}>
          <Section
            id="night"
            labelId="night-label"
            title={<T en="How a night runs" hi="एक रात कैसे चलती है" />}
            sub={<T en="From 22:00 to 04:00, every night." hi="रात 10 बजे से सुबह 4 बजे तक, हर रात।" />}
          >
            <ol className="grid grid-cols-3 gap-5 max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:gap-2.5">
              {STEPS.map((s) => (
                <li
                  key={s.at}
                  className={`${PANEL} flex flex-col gap-4 p-4 max-sm:flex-row max-sm:items-start max-sm:gap-3 max-sm:p-3`}
                >
                  <SceneTile
                    id={s.scene}
                    className="aspect-[16/9] w-full max-sm:aspect-square max-sm:w-[84px] max-sm:shrink-0"
                  />
                  <div className="flex min-w-0 flex-1 flex-col px-1 pb-1 max-sm:px-0 max-sm:pb-0">
                    <div className="flex items-center gap-3 max-sm:gap-2">
                      <span className="type-label inline-flex h-6 items-center rounded-full bg-brand-tint px-2.5 text-brand tabular-nums">
                        {s.at}
                      </span>
                      <h3 className="type-heading">
                        <W w={s.title} />
                      </h3>
                    </div>
                    <p className="type-body-sm mt-2 text-text-2 max-sm:mt-1 max-sm:text-[13px] max-sm:leading-[19px]">
                      <T en={s.en} hi={s.hi} />
                    </p>
                  </div>
                </li>
              ))}
            </ol>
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
