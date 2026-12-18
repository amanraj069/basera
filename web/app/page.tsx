import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DataTag } from "@/components/DataTag";
import { Mark } from "@/components/Mark";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { Count } from "@/components/Count";
import { Reveal } from "@/components/Reveal";
import { Spotlight } from "@/components/Spotlight";
import { CONTAINER } from "@/components/Page";
import { ShelterMap } from "@/components/home/ShelterMap";
import { ReplayCard } from "@/components/home/ReplayCard";
import { RoleCards } from "@/components/home/RoleCards";
import { Headline } from "@/components/home/Headline";
import { NightFrame } from "@/components/home/NightFrame";
import { Drift, TiltIn } from "@/components/home/Depth";
import { SourcesLoop } from "@/components/home/SourcesLoop";
import { Workflow as WorkflowSteps } from "@/components/home/Workflow";
import { BriefingVisual, CountVisual, PinVisual, TimeoutVisual } from "@/components/home/Visuals";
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
        <Workflow />
        <Trust />
        <Closing />
      </main>
      <SiteFooter />
    </>
  );
}

const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`${CONTAINER} ${className}`}>{children}</div>
);

const onFrame =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-3 type-body font-[500] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] ease-basera active:scale-[0.97]";
const frameMain = `${onFrame} bg-on-frame text-frame hover:bg-white hover:shadow-[0_0_0_4px_rgba(191,224,245,0.18),0_8px_30px_-6px_rgba(140,192,224,0.45)]`;
const frameGhost = `${onFrame} border border-frame-line bg-[rgba(255,255,255,0.04)] text-on-frame hover:border-[rgba(255,255,255,0.24)] hover:bg-[rgba(255,255,255,0.08)]`;

function SectionHead({
  id,
  eyebrow,
  title,
  sub,
  align = "center",
}: {
  id: string;
  eyebrow: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  align?: "center" | "left";
}) {
  const centre = align === "center";
  return (
    <Reveal className={centre ? "mx-auto max-w-[720px] text-center" : "max-w-[620px]"}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="type-h2 text-gradient mt-4 pb-1">
        {title}
      </h2>
      {sub && (
        <p className={`type-lead mt-3 max-w-[34em] text-text-2 ${centre ? "mx-auto" : ""}`}>
          {sub}
        </p>
      )}
    </Reveal>
  );
}

const REAL_SOURCE = "Every shelter on the Delhi shelter board's public pages, saved by the harvest";

function Hero() {
  return (
    <NightFrame outer="pt-3" hero>
      <div className="mx-auto flex max-w-[1000px] flex-col items-center px-6 pt-16 pb-[150px] text-center max-sm:px-4 max-sm:pt-12 max-sm:pb-[110px]">
        <Link
          href="/#workflow"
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
        <dl className="mt-12 grid w-full max-w-[680px] grid-cols-3 overflow-hidden rounded-panel border border-frame-line bg-[rgba(255,255,255,0.03)] backdrop-blur-[2px]">
          <HeroStat
            value={<Count to={SHELTER_COUNT} />}
            label={<T en="night shelters" hi="रैन बसेरे" />}
            tag={<DataTag tag="REAL" source={REAL_SOURCE} />}
          />
          <HeroStat
            value={<Count to={BED_COUNT} />}
            label={<T en="beds across Delhi" hi="दिल्ली भर में बिस्तर" />}
            tag={<DataTag tag="REAL" source={REAL_SOURCE} />}
          />
          <HeroStat value="0" label={<T en="photos or names kept" hi="फ़ोटो या नाम रखे गए" />} />
        </dl>
      </div>
    </NightFrame>
  );
}

function HeroStat({ value, label, tag }: { value: ReactNode; label: ReactNode; tag?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 border-frame-line px-4 py-4 not-last:border-r max-sm:px-2 max-sm:py-3">
      <dd className="order-1 font-mono text-[28px] leading-9 max-sm:text-[20px] max-sm:leading-7 font-[500] tracking-[-0.03em] text-on-frame">
        {value}
      </dd>
      <dt className="type-body-sm order-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-on-frame-2 max-sm:text-[12px]">
        {label}
        {tag}
      </dt>
    </div>
  );
}

function Product() {
  return (
    <Wrap className="pt-24 max-sm:pt-16">
      <SectionHead
        id="product-title"
        eyebrow={<T en="Control room" hi="कंट्रोल रूम" />}
        title={<T en="Every stop, every wait, every bed." hi="हर स्टॉप, हर इंतज़ार, हर बिस्तर।" />}
        sub={
          <T
            en="The latest saved night, played back from its own events."
            hi="सबसे नई सेव की गई रात, उसकी अपनी घटनाओं से दोबारा चलती हुई।"
          />
        }
      />
      <TiltIn>
        <div className="card mt-10 overflow-hidden shadow-float">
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
              <div className="mx-auto max-w-[360px] px-6">
                <ShelterMap />
              </div>
            </figure>
          </div>
        </div>
      </TiltIn>
      <div className="mt-10 text-center">
        <p className="type-body-sm text-text-2">
          <T en="Built on real public data and AWS" hi="असली सार्वजनिक आँकड़ों और AWS पर बना" />
        </p>
        <div className="mt-4">
          <SourcesLoop />
        </div>
      </div>
    </Wrap>
  );
}

const FEATURES = [
  {
    visual: <PinVisual />,
    title: { en: "Share a pin, not a photo", hi: "पिन भेजिए, फ़ोटो नहीं" },
    body: {
      en: "Pins near each other become one stop, sent to the nearest free bed by drive time.",
      hi: "पास पास के पिन एक स्टॉप बनते हैं, जो गाड़ी के समय से सबसे पास खाली बिस्तर पर भेजा जाता है।",
    },
  },
  {
    visual: <TimeoutVisual />,
    title: { en: "Silence never stalls the night", hi: "चुप्पी से रात नहीं रुकती" },
    body: {
      en: "Every wait has a timeout. No answer reroutes the van, two misses email the officer.",
      hi: "हर इंतज़ार की समय सीमा है। जवाब नहीं तो वैन आगे, दो बार चूके तो अफ़सर को ईमेल।",
    },
  },
  {
    visual: <BriefingVisual />,
    title: { en: "A Hindi briefing, checked by code", hi: "हिंदी ब्रीफ़िंग, कोड से जाँची हुई" },
    body: {
      en: "Nova Micro writes it and Polly reads it aloud. One wrong number and a fixed template plays.",
      hi: "Nova Micro लिखता है, Polly सुनाता है। एक भी संख्या गलत हो तो तय टेम्पलेट चलता है।",
    },
  },
  {
    visual: <CountVisual />,
    title: { en: "One tap means one bed", hi: "एक टैप, एक बिस्तर" },
    body: {
      en: "Picked up is not sheltered. Only the caretaker's tap counts, and a medical handoff never does.",
      hi: "गाड़ी में बैठना आश्रय नहीं। सिर्फ़ देखभालकर्ता का टैप गिना जाता है, मेडिकल मदद कभी नहीं।",
    },
  },
];

function Features() {
  return (
    <Wrap className="pt-28 max-sm:pt-20">
      <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
        <SectionHead
          id="how-title"
          eyebrow={<T en="How it works" hi="कैसे काम करता है" />}
          title={<T en="Everything one night needs." hi="एक रात के लिए जो चाहिए, सब।" />}
        />
        <div className="mt-10 grid grid-cols-2 gap-3 max-md:grid-cols-1">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title.en} delay={(i % 2) * 0.06}>
              <article className="card lift group flex h-full flex-col overflow-hidden">
                <div className="relative border-b border-line bg-panel px-6 pt-6 pb-4">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--line-strong)_1px,transparent_1px)] [background-size:16px_16px] opacity-50"
                  />
                  <Drift distance={10} className="relative">
                    {f.visual}
                  </Drift>
                </div>
                <div className="p-6">
                  <h3 className="text-[18px] leading-6 font-[600] tracking-[-0.02em]">
                    <T en={f.title.en} hi={f.title.hi} />
                  </h3>
                  <p className="type-body-sm mt-1.5 text-text-2">
                    <T en={f.body.en} hi={f.body.hi} />
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </Wrap>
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

function Workflow() {
  return (
    <div className="pt-28 max-sm:pt-20">
      <NightFrame id="workflow">
        <section
          aria-labelledby="flow-title"
          className="px-12 pt-16 pb-28 max-md:px-6 max-md:pt-12"
        >
          <div className="mx-auto max-w-[1100px]">
            <Reveal className="flex flex-wrap items-end gap-x-12 gap-y-4">
              <div className="flex-[1_1_420px]">
                <p className="eyebrow text-on-frame-2!">
                  <T en="The workflow" hi="वर्कफ़्लो" />
                </p>
                <h2 id="flow-title" className="type-h2 text-gradient-frame mt-4 pb-1">
                  <T en="One night is one Step Functions run." hi="एक रात, एक Step Functions रन।" />
                </h2>
              </div>
              <p className="flex-[1_1_320px] text-on-frame-2">
                <T
                  en="Every wait for a person has a timeout, and every timeout has a next move. Nothing waits forever and nobody is dropped."
                  hi="किसी व्यक्ति के हर इंतज़ार की समय सीमा है, और हर समय सीमा का अगला कदम। कुछ भी हमेशा नहीं रुकता और कोई छूटता नहीं।"
                />
              </p>
            </Reveal>
            <WorkflowSteps steps={FLOW} />
            <div className="type-body-sm mt-8 flex flex-wrap justify-between gap-x-6 gap-y-3 text-on-frame-2">
              <p>
                <T
                  en="Drawn from the state machine in infra, region ap-south-1."
                  hi="infra की स्टेट मशीन से बना, क्षेत्र ap-south-1।"
                />
              </p>
              <a
                href="https://github.com/amanraj069/basera"
                className="group inline-flex items-center gap-1.5 rounded-control font-[500] text-on-frame"
              >
                <T en="Read the code on GitHub" hi="GitHub पर कोड पढ़ें" />
                <Arrow />
              </a>
            </div>
          </div>
        </section>
      </NightFrame>
    </div>
  );
}

const PRIVACY = [
  {
    t: { en: "Nobody moves without a yes", hi: "हाँ के बिना कोई नहीं ले जाया जाता" },
    b: {
      en: "A no is recorded with a reason, and the crew still leaves a blanket.",
      hi: "ना को वजह के साथ दर्ज किया जाता है, और क्रू फिर भी कंबल छोड़ता है।",
    },
  },
  {
    t: { en: "No photos, no names", hi: "कोई फ़ोटो नहीं, कोई नाम नहीं" },
    b: {
      en: "No phone numbers either. Not for people on the street, not for caretakers.",
      hi: "कोई फ़ोन नंबर भी नहीं। न सड़क पर रहने वालों का, न देखभालकर्ताओं का।",
    },
  },
  {
    t: { en: "Gone in 48 hours", hi: "48 घंटे में मिट जाता है" },
    b: {
      en: "The exact spot goes to one crew. Everyone else sees it rounded to about 1 km.",
      hi: "सही जगह सिर्फ़ एक क्रू को दिखती है। बाकी सबको लगभग 1 किलोमीटर तक गोल की हुई।",
    },
  },
  {
    t: { en: "No invented numbers", hi: "कोई गढ़ी हुई संख्या नहीं" },
    b: {
      en: "Every figure says where it came from: real, live, estimate or simulated.",
      hi: "हर आँकड़ा बताता है कि वह कहाँ से आया: असली, लाइव, अनुमान या सिम्युलेटेड।",
    },
  },
];

function Trust() {
  return (
    <Wrap className="pt-28 max-sm:pt-20">
      <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-20">
        <div className="grid grid-cols-[0.9fr_1.1fr] items-start gap-12 max-lg:grid-cols-1 max-lg:gap-8">
          <SectionHead
            id="privacy-title"
            align="left"
            eyebrow={<T en="Privacy" hi="निजता" />}
            title={
              <T en="They never agreed to be on a map." hi="उन्होंने नक्शे पर आने की हामी कभी नहीं भरी।" />
            }
            sub={
              <T
                en="So Basera keeps almost nothing, and lets it go fast."
                hi="इसलिए बसेरा लगभग कुछ नहीं रखता, और जल्दी मिटा देता है।"
              />
            }
          />
          <Reveal delay={0.05} className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            {PRIVACY.map((p, i) => (
              <Spotlight key={p.t.en}>
                <div className="flex h-full flex-col p-5">
                  <p className="type-mono text-[12px] text-text-3">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-5 text-[16px] leading-[22px] font-[600] tracking-[-0.015em]">
                    <T en={p.t.en} hi={p.t.hi} />
                  </h3>
                  <p className="type-body-sm mt-1.5 text-text-2">
                    <T en={p.b.en} hi={p.b.hi} />
                  </p>
                </div>
              </Spotlight>
            ))}
          </Reveal>
        </div>
      </section>
      <section aria-labelledby="try-title" className="pt-28 max-sm:pt-20">
        <SectionHead
          id="try-title"
          eyebrow={<T en="Try it" hi="आज़माइए" />}
          title={<T en="Open any screen." hi="कोई भी स्क्रीन खोलिए।" />}
          sub={
            <T
              en="Each role opens with a ready made account. Nothing to type."
              hi="हर भूमिका एक तैयार खाते से खुलती है। कुछ टाइप नहीं करना।"
            />
          }
        />
        <Reveal
          delay={0.05}
          className="mt-10 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1"
        >
          <RoleCards />
        </Reveal>
      </section>
    </Wrap>
  );
}

function Closing() {
  return (
    <div className="pt-28 pb-4 max-sm:pt-20">
      <NightFrame>
        <div className="mx-auto flex max-w-[760px] flex-col items-center px-6 pt-20 pb-[150px] text-center max-sm:pt-14 max-sm:pb-[110px]">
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
        </div>
      </NightFrame>
    </div>
  );
}
