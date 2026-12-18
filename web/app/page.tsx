import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DataTag } from "@/components/DataTag";
import { Mark } from "@/components/Mark";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { Reveal } from "@/components/Reveal";
import { CONTAINER } from "@/components/Page";
import { ShelterMap } from "@/components/home/ShelterMap";
import { ReplayCard } from "@/components/home/ReplayCard";
import { RoleLinks } from "@/components/home/RoleCards";
import { Headline } from "@/components/home/Headline";
import { NightFrame } from "@/components/home/NightFrame";
import { TiltIn } from "@/components/home/Depth";
import { SourcesLoop } from "@/components/home/SourcesLoop";
import { Workflow as WorkflowSteps } from "@/components/home/Workflow";
import { BriefingMock, CaretakerMock, KeptList, ReportMock, Stage } from "@/components/home/Mocks";
import { BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";

// The front door: what Basera does, the product running, and how to try it.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Product />
        <Features />
        <Closing />
      </main>
      <SiteFooter />
    </>
  );
}

const onFrame =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-3 type-body font-[500] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] ease-basera active:scale-[0.97]";
const frameMain = `${onFrame} bg-on-frame text-frame hover:bg-white hover:shadow-[0_0_0_4px_rgba(191,224,245,0.18),0_8px_30px_-6px_rgba(140,192,224,0.45)]`;
const frameGhost = `${onFrame} border border-frame-line bg-[rgba(255,255,255,0.04)] text-on-frame hover:border-[rgba(255,255,255,0.24)] hover:bg-[rgba(255,255,255,0.08)]`;

const REAL_SOURCE = "Every shelter on the Delhi shelter board's public pages, saved by the harvest";

function Hero() {
  return (
    <NightFrame outer="pt-3" hero horizon={false}>
      <div className="mx-auto flex max-w-[1000px] flex-col items-center px-6 pt-16 pb-[260px] text-center max-sm:px-4 max-sm:pt-12 max-sm:pb-[200px]">
        <Link
          href="/#how"
          className="group type-body-sm mb-8 inline-flex items-center gap-2 rounded-full border border-frame-line bg-[rgba(255,255,255,0.04)] py-1 pr-3 pl-1 text-on-frame-2 transition-colors duration-200 hover:border-[rgba(255,255,255,0.24)] hover:text-on-frame"
        >
          <span className="rounded-full bg-[rgba(140,192,224,0.16)] px-2 py-0.5 font-[500] text-[#bfe0f5]">
            22:00 <T en="to" hi="से" /> 04:00
          </span>
          <T en="See how one night runs" hi="देखिए एक रात कैसे चलती है" />
          <Arrow />
        </Link>
        <Headline />
        <p className="type-lead mt-6 max-w-[34em] text-on-frame-2">
          <T
            en="Basera plans the night for Delhi's winter rescue vans. A passerby shares a pin, code finds the nearest free bed, and nobody counts as sheltered until the caretaker confirms."
            hi="बसेरा दिल्ली की सर्दियों में बचाव वैन के लिए रात की योजना बनाता है। राहगीर पिन भेजता है, कोड पास का खाली बिस्तर ढूँढता है, और देखभालकर्ता की पुष्टि से पहले किसी को आश्रय में नहीं गिना जाता।"
          />
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/report" className={frameMain}>
            <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
            <Arrow />
          </Link>
          <Link href="/night" className={frameGhost}>
            <T en="Watch a night replay" hi="एक रात का रीप्ले देखें" />
          </Link>
        </div>
      </div>
    </NightFrame>
  );
}

// The latest saved night, rising out of the hero.
function Product() {
  return (
    <div className={`${CONTAINER} relative z-10 -mt-[200px] max-sm:-mt-[150px]`}>
      <TiltIn>
        <div className="card overflow-hidden shadow-[var(--highlight),0_40px_80px_-30px_rgba(4,8,11,0.55)]">
          <div className="flex h-11 items-center gap-2.5 border-b border-line bg-panel px-4">
            <Mark size={18} />
            <span className="type-body-sm font-[600]">basera</span>
            <span aria-hidden="true" className="text-text-3">
              /
            </span>
            <span className="type-body-sm text-text-2">
              <T en="Night replay" hi="रात का रीप्ले" />
            </span>
            <Link
              href="/night"
              className="group type-body-sm ml-auto inline-flex items-center gap-1.5 rounded-control px-2 py-1 font-[500] text-text-2 transition-colors hover:bg-surface-sunken hover:text-text"
            >
              <T en="Open" hi="खोलें" />
              <Arrow />
            </Link>
          </div>
          <div className="flex flex-wrap">
            <ReplayCard />
            <figure className="m-0 min-w-0 flex-[1_1_320px] border-l border-line p-5 max-[960px]:border-t max-[960px]:border-l-0">
              <div className="flex items-baseline justify-between gap-2">
                <figcaption className="type-body font-[600]">
                  <T en="Delhi's night shelters" hi="दिल्ली के रैन बसेरे" />
                </figcaption>
                <DataTag tag="REAL" align="end" source={REAL_SOURCE} />
              </div>
              <p className="type-body-sm mt-0.5 mb-3 text-text-2">
                <T
                  en={
                    <>
                      <span className="font-mono">{SHELTER_COUNT}</span> shelters,{" "}
                      <span className="font-mono">{BED_COUNT.toLocaleString("en-IN")}</span> beds
                    </>
                  }
                  hi={
                    <>
                      <span className="font-mono">{SHELTER_COUNT}</span> आश्रय,{" "}
                      <span className="font-mono">{BED_COUNT.toLocaleString("en-IN")}</span> बिस्तर
                    </>
                  }
                />
              </p>
              <div className="mx-auto max-w-[340px] px-6">
                <ShelterMap />
              </div>
            </figure>
          </div>
        </div>
      </TiltIn>
      <div className="mt-14 text-center">
        <p className="type-body-sm text-text-3">
          <T en="Built on real public data and AWS" hi="असली सार्वजनिक आँकड़ों और AWS पर बना" />
        </p>
        <div className="mt-4">
          <SourcesLoop />
        </div>
      </div>
    </div>
  );
}

function Cell({
  stage,
  title,
  body,
  className = "",
  delay = 0,
}: {
  stage: ReactNode;
  title: ReactNode;
  body: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <article className="card lift flex h-full flex-col overflow-hidden">
        <Stage>{stage}</Stage>
        <div className="p-6">
          <h3 className="text-[17px] leading-6 font-[600] tracking-[-0.02em]">{title}</h3>
          <p className="type-body-sm mt-1 max-w-[46ch] text-text-2">{body}</p>
        </div>
      </article>
    </Reveal>
  );
}

const FLOW = [
  {
    name: { en: "Plan", hi: "योजना" },
    what: {
      en: "Amazon Location picks the nearest free bed by drive time",
      hi: "Amazon Location गाड़ी के समय से सबसे पास का खाली बिस्तर चुनता है",
    },
    next: { en: "Runs at 22:00", hi: "रात 10 बजे चलता है" },
  },
  {
    name: { en: "Officer approves", hi: "अफ़सर की मंज़ूरी" },
    what: { en: "Task token, 20 minutes", hi: "टास्क टोकन, 20 मिनट" },
    next: { en: "No answer: email the officer", hi: "जवाब नहीं: अफ़सर को ईमेल" },
  },
  {
    name: { en: "Crew accepts", hi: "क्रू की स्वीकृति" },
    what: { en: "Task token, 10 minutes", hi: "टास्क टोकन, 10 मिनट" },
    next: { en: "No answer: reassign the van", hi: "जवाब नहीं: वैन दूसरे को" },
  },
  {
    name: { en: "Hindi briefing", hi: "हिंदी ब्रीफ़िंग" },
    what: {
      en: "Nova Micro writes, code checks, Polly speaks",
      hi: "Nova Micro लिखता है, कोड जाँचता है, Polly बोलता है",
    },
    next: { en: "Check fails: a fixed template plays", hi: "जाँच फ़ेल: तय टेम्पलेट चलता है" },
  },
  {
    name: { en: "Crew at stop", hi: "क्रू स्टॉप पर" },
    what: { en: "Task token, 30 minutes", hi: "टास्क टोकन, 30 मिनट" },
    next: { en: "No answer: escalate", hi: "जवाब नहीं: ऊपर भेजें" },
  },
  {
    name: { en: "Caretaker confirms", hi: "देखभालकर्ता की पुष्टि" },
    what: {
      en: "Task token, 45 minutes. Only this counts as sheltered",
      hi: "टास्क टोकन, 45 मिनट। सिर्फ़ यही आश्रय में गिना जाता है",
    },
    next: {
      en: "No answer: reroute, twice, then escalate",
      hi: "जवाब नहीं: दो बार आगे भेजें, फिर ऊपर",
    },
  },
  {
    name: { en: "02:00 revisit", hi: "रात 2 बजे दोबारा" },
    what: {
      en: "Severe nights only, for everyone who said no",
      hi: "सिर्फ़ बहुत ठंडी रातों में, मना करने वालों के लिए",
    },
    next: { en: "A blanket either way", hi: "हर हाल में कंबल" },
  },
  {
    name: { en: "04:00 tally", hi: "सुबह 4 बजे गिनती" },
    what: {
      en: "DynamoDB counts people, S3 keeps the replay",
      hi: "DynamoDB लोगों को गिनता है, S3 रीप्ले रखता है",
    },
    next: { en: "CloudWatch alarms on a failed run", hi: "रन फ़ेल हो तो CloudWatch अलार्म" },
  },
];

function Features() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className={`${CONTAINER} scroll-mt-20 pt-24 max-sm:pt-16`}
    >
      <Reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
        <div className="max-w-[560px]">
          <p className="eyebrow">
            <T en="How it works" hi="कैसे काम करता है" />
          </p>
          <h2 id="how-title" className="type-h2 text-gradient mt-4 pb-1">
            <T en="Everything one night needs." hi="एक रात के लिए जो चाहिए, सब।" />
          </h2>
        </div>
        <p className="max-w-[400px] text-text-2">
          <T
            en="Code decides every number. Every wait has a timeout. Nobody counts as sheltered until a caretaker says so."
            hi="हर संख्या कोड तय करता है। हर इंतज़ार की समय सीमा है। देखभालकर्ता की हाँ से पहले कोई आश्रय में नहीं गिना जाता।"
          />
        </p>
      </Reveal>

      <div className="mt-10 grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-md:grid-cols-1">
        <Cell
          stage={<ReportMock />}
          title={<T en="Share a pin, not a photo" hi="पिन भेजिए, फ़ोटो नहीं" />}
          body={
            <T
              en="A spot, a head count and a landmark. Nearby pins become one stop for the nearest free bed."
              hi="जगह, लोगों की गिनती और एक निशानी। पास पास के पिन सबसे पास खाली बिस्तर के लिए एक स्टॉप बनते हैं।"
            />
          }
        />
        <Cell
          className="col-span-2 max-lg:col-span-1"
          delay={0.06}
          stage={<CaretakerMock />}
          title={<T en="One tap means one bed" hi="एक टैप, एक बिस्तर" />}
          body={
            <T
              en="Picked up is not sheltered. Only the caretaker's tap counts. Silence reroutes the van, then emails the officer."
              hi="गाड़ी में बैठना आश्रय नहीं। सिर्फ़ देखभालकर्ता का टैप गिना जाता है। चुप्पी पर वैन आगे जाती है, फिर अफ़सर को ईमेल।"
            />
          }
        />
        <Cell
          className="col-span-2 max-lg:col-span-1"
          stage={<BriefingMock />}
          title={<T en="A Hindi briefing, checked by code" hi="हिंदी ब्रीफ़िंग, कोड से जाँची हुई" />}
          body={
            <T
              en="Nova Micro writes it and Polly reads it aloud. If one number differs from the plan, a fixed template plays instead."
              hi="Nova Micro लिखता है, Polly सुनाता है। अगर एक भी संख्या योजना से अलग हो, तो तय टेम्पलेट चलता है।"
            />
          }
        />
        <Reveal delay={0.06}>
          <article id="privacy" className="card lift flex h-full scroll-mt-24 flex-col p-6">
            <p className="eyebrow">
              <T en="Privacy" hi="निजता" />
            </p>
            <h3 className="mt-3 text-[17px] leading-6 font-[600] tracking-[-0.02em]">
              <T en="They never agreed to be on a map." hi="उन्होंने नक्शे पर आने की हामी कभी नहीं भरी।" />
            </h3>
            <p className="type-body-sm mt-1 mb-5 text-text-2">
              <T en="So Basera keeps almost nothing." hi="इसलिए बसेरा लगभग कुछ नहीं रखता।" />
            </p>
            <KeptList />
          </article>
        </Reveal>
        <Reveal className="col-span-3 max-lg:col-span-2 max-md:col-span-1">
          <article className="relative overflow-hidden rounded-panel border border-frame-line bg-frame p-8 text-on-frame max-sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_80%_at_100%_0%,rgba(120,180,222,0.16),transparent_70%)]"
            />
            <div className="relative grid grid-cols-[minmax(0,320px)_minmax(0,1fr)] items-center gap-10 max-lg:grid-cols-1 max-lg:gap-8">
              <div>
                <p className="eyebrow text-on-frame-2!">
                  <T en="The workflow" hi="वर्कफ़्लो" />
                </p>
                <h3 className="mt-3 text-[22px] leading-7 font-[600] tracking-[-0.025em]">
                  <T en="One night is one Step Functions run." hi="एक रात, एक Step Functions रन।" />
                </h3>
                <a
                  href="https://github.com/amanraj069/basera"
                  className="group type-body-sm mt-4 inline-flex items-center gap-1.5 rounded-control font-[500] text-on-frame-2 transition-colors hover:text-on-frame"
                >
                  <T en="Read the state machine" hi="स्टेट मशीन पढ़ें" />
                  <Arrow />
                </a>
              </div>
              <WorkflowSteps steps={FLOW} compact />
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <div className="pt-24 pb-4 max-sm:pt-16">
      <NightFrame>
        <div className="mx-auto flex max-w-[760px] flex-col items-center px-6 pt-20 pb-[140px] text-center max-sm:pt-14 max-sm:pb-[110px]">
          <h2 className="type-h2 text-gradient-frame pb-1">
            <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
          </h2>
          <p className="type-lead mt-3 max-w-[32em] text-on-frame-2">
            <T
              en="Share the spot and how many people. If someone looks unwell, call 112 first."
              hi="जगह और लोगों की संख्या बताइए। अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें।"
            />
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/report" className={frameMain}>
              <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
              <Arrow />
            </Link>
            <Link href="/night" className={frameGhost}>
              <T en="Watch a night replay" hi="एक रात का रीप्ले देखें" />
            </Link>
          </div>
          <div className="mt-10 w-full border-t border-frame-line pt-8">
            <RoleLinks />
          </div>
        </div>
      </NightFrame>
    </div>
  );
}
