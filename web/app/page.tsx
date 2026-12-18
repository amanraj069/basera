import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DataTag } from "@/components/DataTag";
import { Mark } from "@/components/Mark";
import { T } from "@/components/T";
import { Count } from "@/components/Count";
import { Spotlight } from "@/components/Spotlight";
import { ShelterMap } from "@/components/home/ShelterMap";
import { ReplayCard } from "@/components/home/ReplayCard";
import { RoleCards } from "@/components/home/RoleCards";
import { Headline } from "@/components/home/Headline";
import { Horizon, Snow } from "@/components/home/Snow";
import { SourcesLoop } from "@/components/home/SourcesLoop";
import { FeatureTabs, type Feature } from "@/components/home/FeatureTabs";
import { BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";

// The front door: what Basera does, the product running, and how to try it.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Product />
        <BuiltOn />
        <How />
        <Workflow />
        <Privacy />
        <TryIt />
        <Closing />
      </main>
      <SiteFooter />
    </>
  );
}

const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-[1200px] px-6 max-sm:px-4 ${className}`}>{children}</div>
);

// A night sky frame, set in from the page edges.
function NightFrame({
  children,
  className = "",
  outer = "",
}: {
  children: ReactNode;
  className?: string;
  outer?: string;
}) {
  return (
    <div className={`px-3 sm:px-4 ${outer}`}>
      <section
        className={`relative isolate mx-auto max-w-[1400px] overflow-hidden rounded-band border border-frame-line bg-frame text-on-frame ${className}`}
      >
        <Snow />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_42%_at_50%_42%,rgba(6,11,16,0.82),transparent)]"
        />
        <Horizon />
        <div className="relative">{children}</div>
      </section>
    </div>
  );
}

const onFrame =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-3 type-body font-[500] transition-[background-color,border-color,transform] duration-[130ms] active:scale-[0.985]";
const frameMain = `${onFrame} bg-on-frame text-frame hover:bg-[#d7e6f0]`;
const frameGhost = `${onFrame} border border-frame-line bg-[rgba(255,255,255,0.04)] text-on-frame hover:border-[rgba(255,255,255,0.22)] hover:bg-[rgba(255,255,255,0.08)]`;

function SectionHead({
  id,
  eyebrow,
  title,
  sub,
}: {
  id: string;
  eyebrow: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[760px] text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="type-h2 mt-4">
        {title}
      </h2>
      {sub && <p className="type-lead mx-auto mt-4 max-w-[34em] text-text-2">{sub}</p>}
    </div>
  );
}

function Hero() {
  return (
    <NightFrame outer="pt-3">
      <div className="mx-auto flex max-w-[1000px] flex-col items-center px-6 pt-20 pb-[180px] text-center max-sm:px-4 max-sm:pt-14 max-sm:pb-[130px]">
        <Link
          href="/night"
          className="type-body-sm mb-9 inline-flex items-center gap-2 rounded-full border border-frame-line bg-[rgba(255,255,255,0.04)] py-1 pr-3 pl-1 text-on-frame-2 hover:border-[rgba(255,255,255,0.22)] hover:text-on-frame"
        >
          <span className="rounded-full bg-[rgba(140,192,224,0.16)] px-2 py-0.5 font-[500] text-[#bfe0f5]">
            <T en="Prototype" hi="प्रोटोटाइप" />
          </span>
          <span className="max-sm:hidden">
            <T en="No rescue team uses it yet." hi="कोई बचाव दल इसे अभी इस्तेमाल नहीं करता।" />
          </span>
          <T en="Replay a demo night →" hi="डेमो रात देखें →" />
        </Link>
        <Headline />
        <p className="type-lead mt-7 max-w-[36em] text-on-frame-2">
          <T
            en="Basera plans the night for Delhi's winter rescue vans. A passerby shares a pin, code finds the nearest shelter with room, and nobody counts as sheltered until a caretaker confirms the bed."
            hi="बसेरा दिल्ली की सर्दियों में बचाव वैन के लिए रात की योजना बनाता है। राहगीर एक पिन भेजता है, कोड पास का खाली बिस्तर वाला आश्रय ढूँढता है, और जब तक देखभालकर्ता बिस्तर पक्का न करे, किसी को आश्रय में नहीं गिना जाता।"
          />
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/report" className={frameMain}>
            <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
          </Link>
          <Link href="/night" className={frameGhost}>
            <T en="Replay a demo night" hi="डेमो रात देखें" />
          </Link>
        </div>
        <p className="type-body-sm mt-4 text-on-frame-2">
          <T
            en="No sign up. No photos. Your pin is gone in 48 hours."
            hi="कोई साइन अप नहीं। कोई फ़ोटो नहीं। आपका पिन 48 घंटे में मिट जाता है।"
          />
        </p>
        <dl className="mt-14 grid w-full max-w-[720px] grid-cols-3 overflow-hidden rounded-panel border border-frame-line bg-[rgba(255,255,255,0.03)] backdrop-blur-[2px] max-sm:grid-cols-1">
          <HeroStat
            value={<Count to={SHELTER_COUNT} />}
            label={<T en="night shelters in Delhi" hi="दिल्ली में रैन बसेरे" />}
            tag={
              <DataTag
                tag="REAL"
                source="Every shelter on the Delhi shelter board's public pages, saved by the harvest"
              />
            }
          />
          <HeroStat
            value={<Count to={BED_COUNT} />}
            label={<T en="beds across them" hi="उनमें कुल बिस्तर" />}
            tag={
              <DataTag
                tag="REAL"
                source="Every shelter on the Delhi shelter board's public pages, saved by the harvest"
              />
            }
          />
          <HeroStat
            value="22:00"
            label={<T en="to 04:00, every night" hi="से सुबह 04:00 तक, हर रात" />}
          />
        </dl>
      </div>
    </NightFrame>
  );
}

function HeroStat({ value, label, tag }: { value: ReactNode; label: ReactNode; tag?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 border-frame-line px-4 py-5 not-last:border-r max-sm:not-last:border-r-0 max-sm:not-last:border-b">
      <dd className="order-1 font-mono text-[30px] leading-9 font-[500] tracking-[-0.03em] text-on-frame">
        {value}
      </dd>
      <dt className="type-body-sm order-2 flex items-center gap-2 text-on-frame-2">
        {label}
        {tag}
      </dt>
    </div>
  );
}

function Product() {
  return (
    <Wrap className="pt-[120px] max-sm:pt-20">
      <SectionHead
        id="product-title"
        eyebrow={<T en="The product, running" hi="चलता हुआ प्रोडक्ट" />}
        title={
          <T
            en="One night, played back from the real run."
            hi="एक रात, असली रन से दोबारा चलती हुई।"
          />
        }
        sub={
          <T
            en="This is the newest saved demo night, replayed from its own events. Every stop, every timeout, every bed."
            hi="यह सबसे नई सेव की गई डेमो रात है, उसकी अपनी घटनाओं से दोबारा चलती हुई। हर स्टॉप, हर समय सीमा, हर बिस्तर।"
          />
        }
      />
      <div className="card mt-12 overflow-hidden shadow-float">
        <div className="flex h-11 items-center gap-2.5 border-b border-line bg-panel px-4">
          <Mark size={18} />
          <span className="type-body-sm font-[600]">basera</span>
          <span aria-hidden="true" className="text-text-3">
            /
          </span>
          <span className="type-body-sm text-text-2">
            <T en="Demo night" hi="डेमो रात" />
          </span>
          <span className="ml-auto">
            <DataTag tag="SIMULATED" align="end" />
          </span>
        </div>
        <div className="flex flex-wrap">
          <ReplayCard />
          <figure className="m-0 min-w-0 flex-[1_1_320px] border-l border-line p-5 max-[960px]:border-t max-[960px]:border-l-0">
            <div className="flex items-baseline justify-between gap-2">
              <figcaption className="type-body font-[600]">
                <T en="Delhi's night shelters" hi="दिल्ली के रैन बसेरे" />
              </figcaption>
              <DataTag
                tag="REAL"
                align="end"
                source="Every shelter on the Delhi shelter board's public pages, saved by the harvest"
              />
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
            <div className="mx-auto max-w-[380px] px-6">
              <ShelterMap />
            </div>
            <p className="type-body-sm mt-3 text-text-2">
              <T
                en="The beds exist. Getting the right person to a free one at 1 AM is the hard part."
                hi="बिस्तर मौजूद हैं। मुश्किल है रात 1 बजे सही व्यक्ति को खाली बिस्तर तक पहुँचाना।"
              />
            </p>
          </figure>
        </div>
      </div>
    </Wrap>
  );
}

function BuiltOn() {
  return (
    <Wrap className="pt-20 text-center">
      <p className="type-body-sm text-text-2">
        <T
          en="Built only on real public data and clearly tagged demo nights"
          hi="सिर्फ़ असली सार्वजनिक आँकड़ों और साफ़ चिह्नित डेमो रातों पर बना"
        />
      </p>
      <div className="mt-5">
        <SourcesLoop />
      </div>
    </Wrap>
  );
}

// A small working piece of the product, shown inside a feature.
const Mock = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div
    aria-hidden="true"
    className={`card type-body-sm mx-auto w-full max-w-[420px] p-5 shadow-float ${className}`}
  >
    {children}
  </div>
);

const Sim = () => <DataTag tag="SIMULATED" align="end" />;

const FEATURES: Feature[] = [
  {
    id: "share",
    tab: <T en="Share a pin" hi="पिन भेजें" />,
    title: <T en="Share a pin in under a minute." hi="एक मिनट में पिन भेजिए।" />,
    body: (
      <T
        en="Anyone who sees a person sleeping outside can tell the night crew where. No app, no sign up."
        hi="बाहर किसी को सोते देखने वाला कोई भी व्यक्ति रात की टीम को जगह बता सकता है। न ऐप, न साइन अप।"
      />
    ),
    points: [
      {
        title: <T en="A pin, a landmark, a count" hi="पिन, पहचान की जगह, गिनती" />,
        body: <T en="Nothing else is asked." hi="इसके सिवा कुछ नहीं पूछा जाता।" />,
      },
      {
        title: <T en="No photos, no names" hi="कोई फ़ोटो नहीं, कोई नाम नहीं" />,
        body: <T en="The pin is gone in 48 hours." hi="पिन 48 घंटे में मिट जाता है।" />,
      },
      {
        title: <T en="Into tonight's plan" hi="आज रात की योजना में" />,
        body: (
          <T
            en="The report joins the next plan the officer approves."
            hi="सूचना अफ़सर की अगली मंज़ूर योजना में जुड़ जाती है।"
          />
        ),
      },
    ],
    mock: (
      <Mock className="flex flex-col gap-3.5">
        <div>
          <p className="mb-1.5 font-[500]">
            <T en="Landmark" hi="पहचान की जगह" />
          </p>
          <p className="rounded-control border border-line-strong bg-surface px-3 py-2.5 text-text-3">
            <T
              en="For example, under the flyover near the bus stand"
              hi="जैसे, बस स्टैंड के पास फ़्लाईओवर के नीचे"
            />
          </p>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-[500]">
            <T en="People" hi="लोग" />
          </span>
          <span className="flex items-center gap-3.5">
            <span className="flex size-8 items-center justify-center rounded-control border border-line-strong">
              −
            </span>
            <span className="font-mono text-[16px] font-[500]">1</span>
            <span className="flex size-8 items-center justify-center rounded-control border border-line-strong">
              +
            </span>
          </span>
        </div>
        <p className="rounded-control bg-brand py-2.5 text-center font-[500] text-on-brand">
          <T en="Send report" hi="सूचना भेजें" />
        </p>
      </Mock>
    ),
  },
  {
    id: "briefing",
    tab: <T en="Hindi briefing" hi="हिंदी ब्रीफ़िंग" />,
    title: <T en="A briefing in Hindi, checked by code." hi="हिंदी ब्रीफ़िंग, कोड से जाँची हुई।" />,
    body: (
      <T
        en="Nova Micro writes the crew's briefing and Polly reads it aloud. Code decides every number in it."
        hi="Nova Micro क्रू की ब्रीफ़िंग लिखता है और Polly उसे पढ़कर सुनाता है। उसमें हर संख्या कोड तय करता है।"
      />
    ),
    points: [
      {
        title: <T en="Checked on every run" hi="हर बार जाँच" />,
        body: (
          <T
            en="A number that is not in tonight's plan gets it rejected."
            hi="आज की योजना से अलग कोई संख्या हो, तो वह खारिज हो जाती है।"
          />
        ),
      },
      {
        title: <T en="Never silent" hi="कभी चुप नहीं" />,
        body: (
          <T
            en="If the check fails, a fixed template plays instead."
            hi="जाँच फ़ेल हो, तो उसकी जगह तय टेम्पलेट चलता है।"
          />
        ),
      },
    ],
    mock: (
      <Mock>
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand">
            <svg width="12" height="14" viewBox="0 0 12 14">
              <path d="M1 1 L11 7 L1 13 Z" fill="var(--on-brand)" />
            </svg>
          </span>
          <span className="relative h-1 flex-1 rounded-full bg-surface-sunken">
            <span className="absolute inset-y-0 left-0 w-[38%] rounded-full bg-brand" />
          </span>
          <span className="type-mono text-[12px] text-text-2">0:14</span>
        </div>
        <p className="mt-4 font-[500]">
          <T
            en="Van 2, first stop Town Hall, Chandni Chowk. 1 person. Go back at 2 AM."
            hi="वैन 2, पहला स्टॉप टाउन हॉल, चांदनी चौक। 1 व्यक्ति। रात 2 बजे दोबारा जाना है।"
          />
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-2 font-[500] text-sheltered">
          <T en="Checked against tonight's numbers" hi="आज रात की संख्याओं से जाँचा गया" />
          <Sim />
        </p>
      </Mock>
    ),
  },
  {
    id: "bed",
    tab: <T en="Bed given" hi="बिस्तर दिया" />,
    title: <T en="One tap means one bed." hi="एक टैप, एक बिस्तर।" />,
    body: (
      <T
        en="Caretakers set free beds at 22:00, then confirm each arrival. Only that tap counts someone as sheltered."
        hi="देखभालकर्ता रात 10 बजे खाली बिस्तर दर्ज करते हैं, फिर हर आने वाले की पुष्टि करते हैं। सिर्फ़ वही टैप किसी को आश्रय में गिनता है।"
      />
    ),
    points: [
      {
        title: <T en="Picked up is not sheltered" hi="गाड़ी में बैठना आश्रय नहीं" />,
        body: (
          <T
            en="The count waits for the caretaker, not the van."
            hi="गिनती देखभालकर्ता का इंतज़ार करती है, वैन का नहीं।"
          />
        ),
      },
      {
        title: <T en="A medical handoff is not either" hi="मेडिकल मदद भी आश्रय नहीं" />,
        body: <T en="It is counted on its own." hi="उसकी गिनती अलग होती है।" />,
      },
    ],
    mock: (
      <Mock>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-[600]">Mori Gate Terminal 2</span>
          <Sim />
        </div>
        <p className="mt-0.5 mb-4 text-text-2">
          <T en="Van 1 is here with 2 people" hi="वैन 1 यहाँ 2 लोगों के साथ है" />
        </p>
        <p className="rounded-control bg-sheltered py-3 text-center text-[16px] font-[600] text-on-state">
          <T en="Bed given" hi="बिस्तर दिया" />
        </p>
      </Mock>
    ),
  },
  {
    id: "reroute",
    tab: <T en="Reroute" hi="आगे भेजना" />,
    title: <T en="Silence never stalls the night." hi="चुप्पी से रात नहीं रुकती।" />,
    body: (
      <T
        en="Every wait for a person has a timeout. If a shelter does not confirm, the van goes to the next free bed."
        hi="किसी व्यक्ति के हर इंतज़ार की समय सीमा है। आश्रय पुष्टि न करे, तो वैन अगले खाली बिस्तर पर जाती है।"
      />
    ),
    points: [
      {
        title: <T en="Two reroutes, then an email" hi="दो बार आगे, फिर ईमेल" />,
        body: (
          <T en="The night officer hears about it at once." hi="रात के अफ़सर को तुरंत पता चलता है।" />
        ),
      },
      {
        title: <T en="Drive time, not distance" hi="दूरी नहीं, गाड़ी का समय" />,
        body: (
          <T
            en="Amazon Location picks the next shelter with room."
            hi="Amazon Location अगला खाली आश्रय चुनता है।"
          />
        ),
      },
    ],
    mock: (
      <Mock className="flex flex-col gap-4">
        <Step
          dot={<span className="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-waiting" />}
          title={<T en="Waiting on the caretaker" hi="देखभालकर्ता का इंतज़ार" />}
          body={
            <T
              en="The bed must be confirmed within 45 minutes"
              hi="बिस्तर 45 मिनट में पक्का होना चाहिए"
            />
          }
        />
        <Step
          dot={<span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-waiting" />}
          title={<T en="No answer, so the van is rerouted" hi="जवाब नहीं, तो वैन आगे भेजी गई" />}
          body={
            <T
              en="To the next shelter with room, by drive time"
              hi="गाड़ी के समय से अगले खाली आश्रय तक"
            />
          }
        />
        <Step
          dot={<span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-escalated" />}
          title={<T en="Two misses, so it escalates" hi="दो बार चूका, तो ऊपर भेजा गया" />}
          body={
            <T en="The night officer gets an email at once" hi="रात के अफ़सर को तुरंत ईमेल जाता है" />
          }
        />
      </Mock>
    ),
  },
  {
    id: "revisit",
    tab: <T en="02:00 revisit" hi="रात 2 बजे दोबारा" />,
    title: <T en="A no tonight is not a no forever." hi="आज की ना, हमेशा की ना नहीं।" />,
    body: (
      <T
        en="On severe nights the van goes back at 02:00 to everyone who said no, and leaves a blanket either way. After Premchand's story of one winter night, Poos ki Raat."
        hi="बहुत ठंडी रातों में वैन रात 2 बजे हर उस व्यक्ति के पास दोबारा जाती है जिसने मना किया था, और हर हाल में कंबल छोड़ती है। प्रेमचंद की कहानी पूस की रात की याद में।"
      />
    ),
    points: [
      {
        title: <T en="The reason is kept" hi="वजह दर्ज रहती है" />,
        body: (
          <T
            en="Theft fear, family, hygiene, belongings or other."
            hi="चोरी का डर, परिवार, साफ़ सफ़ाई, सामान या कुछ और।"
          />
        ),
      },
      {
        title: <T en="Severe nights only" hi="सिर्फ़ बहुत ठंडी रातें" />,
        body: <T en="Set by the cold check at 18:00." hi="शाम 6 बजे की ठंड जाँच से तय।" />,
      },
    ],
    mock: (
      <div
        aria-hidden="true"
        className="type-body-sm mx-auto w-full max-w-[420px] rounded-panel border border-frame-line bg-frame p-5 text-on-frame shadow-float"
      >
        <div className="type-mono flex justify-between text-[12px] text-on-frame-2">
          <span>22:00</span>
          <span>02:00</span>
          <span>04:00</span>
        </div>
        <div className="relative mt-2 h-7">
          <div className="absolute inset-x-0 top-[13px] h-px bg-frame-line" />
          <span className="absolute top-2 left-0 size-3 rounded-full bg-on-frame-2" />
          <span className="absolute top-1 left-[66.6%] size-5 -translate-x-1/2 rounded-full bg-on-frame shadow-[0_0_0_6px_rgba(140,192,224,0.18)]" />
          <span className="absolute top-2 right-0 size-3 rounded-full bg-on-frame-2" />
        </div>
        <p className="mt-3 text-on-frame-2">
          <T
            en="Revisit queued for everyone who said no at the first stop"
            hi="पहले स्टॉप पर मना करने वाले हर व्यक्ति के लिए दोबारा जाना तय"
          />
        </p>
      </div>
    ),
  },
  {
    id: "morning",
    tab: <T en="Morning view" hi="सुबह का नतीजा" />,
    title: <T en="A morning view that teaches." hi="सुबह का नतीजा, जो कुछ सिखाए।" />,
    body: (
      <T
        en="At 04:00 the night closes with who is inside, and where and why people said no."
        hi="सुबह 4 बजे रात बंद होती है, यह बताते हुए कि कौन अंदर है, और लोगों ने कहाँ और क्यों मना किया।"
      />
    ),
    points: [
      {
        title: <T en="Counted in DynamoDB" hi="DynamoDB में गिनती" />,
        body: <T en="The replay is kept in S3." hi="रीप्ले S3 में रखा जाता है।" />,
      },
      {
        title: <T en="Refusals by area" hi="इलाके के हिसाब से मना" />,
        body: <T en="So next winter starts smarter." hi="ताकि अगली सर्दी बेहतर शुरू हो।" />,
      },
    ],
    mock: (
      <Mock>
        <div className="flex justify-between">
          <span className="font-[600]">
            <T en="Demo night" hi="डेमो रात" />
          </span>
          <Sim />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-control border border-line p-3">
            <p className="font-mono text-[26px] leading-8 font-[500]">2</p>
            <p className="text-[13px] text-text-2">
              <T en="sheltered" hi="आश्रय में" />
            </p>
          </div>
          <div className="rounded-control border border-line p-3">
            <p className="font-mono text-[26px] leading-8 font-[500]">3</p>
            <p className="text-[13px] text-text-2">
              <T en="medical handoff" hi="मेडिकल मदद" />
            </p>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-[19px] text-text-2">
          <T
            en="Said no in Central Delhi: fear of theft, then belongings at the revisit."
            hi="मध्य दिल्ली में मना किया: पहले चोरी का डर, फिर दोबारा जाने पर सामान।"
          />
        </p>
      </Mock>
    ),
  },
];

function How() {
  return (
    <Wrap className="pt-[120px] max-sm:pt-20">
      <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
        <SectionHead
          id="how-title"
          eyebrow={<T en="How it works" hi="कैसे काम करता है" />}
          title={<T en="Everything one night needs." hi="एक रात के लिए जो चाहिए, सब।" />}
          sub={
            <T
              en="From a passerby's pin to a confirmed bed, with every wait timed and every silence followed up."
              hi="राहगीर के पिन से पक्के बिस्तर तक। हर इंतज़ार का समय तय, और हर चुप्पी पर अगला कदम।"
            />
          }
        />
        <div className="mt-12">
          <FeatureTabs features={FEATURES} />
        </div>
      </section>
    </Wrap>
  );
}

function Step({ dot, title, body }: { dot: ReactNode; title: ReactNode; body: ReactNode }) {
  return (
    <div className="flex gap-3">
      {dot}
      <div>
        <p className="font-[600]">{title}</p>
        <p className="text-text-2">{body}</p>
      </div>
    </div>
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
    <div className="pt-[120px] max-sm:pt-20">
      <NightFrame>
        <section
          aria-labelledby="flow-title"
          className="px-12 pt-16 pb-24 max-md:px-6 max-md:pt-12"
        >
          <div className="mx-auto max-w-[1100px]">
            <div className="flex flex-wrap items-end gap-x-12 gap-y-4">
              <div className="flex-[1_1_420px]">
                <p className="eyebrow text-on-frame-2!">
                  <T en="The workflow" hi="वर्कफ़्लो" />
                </p>
                <h2 id="flow-title" className="type-h2 mt-4">
                  <T en="One night is one Step Functions run." hi="एक रात, एक Step Functions रन।" />
                </h2>
              </div>
              <p className="flex-[1_1_320px] text-on-frame-2">
                <T
                  en="Every wait for a person has a timeout, and every timeout has a next move. Nothing waits forever and nobody is dropped."
                  hi="किसी व्यक्ति के हर इंतज़ार की समय सीमा है, और हर समय सीमा का अगला कदम। कुछ भी हमेशा नहीं रुकता और कोई छूटता नहीं।"
                />
              </p>
            </div>
            <ol className="mt-12 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
              {FLOW.map((f, i) => (
                <li
                  key={f.name.en}
                  className="rounded-panel border border-frame-line bg-[rgba(255,255,255,0.03)] px-[18px] py-4 backdrop-blur-[2px]"
                >
                  <p className="type-mono text-[12px] text-on-frame-2">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-2 font-[600]">
                    <T en={f.name.en} hi={f.name.hi} />
                  </p>
                  <p className="type-body-sm mt-0.5 text-on-frame-2">
                    <T en={f.what.en} hi={f.what.hi} />
                  </p>
                  <p className="type-body-sm mt-3 border-t border-frame-line pt-3 text-on-frame">
                    <T en={f.next.en} hi={f.next.hi} />
                  </p>
                </li>
              ))}
            </ol>
            <div className="type-body-sm mt-7 flex flex-wrap justify-between gap-x-6 gap-y-3 text-on-frame-2">
              <p>
                <T
                  en="Drawn from the deployed state machine in ap-south-1. Demo mode shortens each wait to 30 or 45 seconds."
                  hi="ap-south-1 में लगी स्टेट मशीन से बना। डेमो में हर इंतज़ार 30 या 45 सेकंड का होता है।"
                />
              </p>
              <a
                href="https://github.com/amanraj069/basera"
                className="rounded-control font-[500] text-on-frame hover:underline"
              >
                <T en="Read the code on GitHub →" hi="GitHub पर कोड पढ़ें →" />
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

function Privacy() {
  return (
    <Wrap className="pt-[120px] max-sm:pt-20">
      <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-20">
        <SectionHead
          id="privacy-title"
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
        <div className="mt-12 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {PRIVACY.map((p, i) => (
            <Spotlight key={p.t.en}>
              <div className="flex h-full flex-col p-6">
                <p className="type-mono text-[12px] text-text-3">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-8 text-[18px] leading-6 font-[600] tracking-[-0.015em]">
                  <T en={p.t.en} hi={p.t.hi} />
                </h3>
                <p className="type-body-sm mt-2 text-text-2">
                  <T en={p.b.en} hi={p.b.hi} />
                </p>
              </div>
            </Spotlight>
          ))}
        </div>
      </section>
    </Wrap>
  );
}

function TryIt() {
  return (
    <Wrap className="pt-[120px] max-sm:pt-20">
      <section aria-labelledby="try-title">
        <SectionHead
          id="try-title"
          eyebrow={<T en="Try it" hi="आज़माइए" />}
          title={<T en="Run a night yourself." hi="खुद एक रात चलाइए।" />}
          sub={
            <T
              en={
                <>
                  Every role opens with a seeded demo login. Nothing to type, and everything is
                  tagged <DataTag tag="SIMULATED" />
                </>
              }
              hi={
                <>
                  हर भूमिका एक तैयार डेमो लॉगिन से खुलती है। कुछ टाइप नहीं करना, और सब कुछ{" "}
                  <DataTag tag="SIMULATED" /> चिह्नित है।
                </>
              }
            />
          }
        />
        <div className="mt-12 grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          <RoleCards />
        </div>
      </section>
    </Wrap>
  );
}

function Closing() {
  return (
    <div className="pt-[120px] pb-4 max-sm:pt-20">
      <NightFrame>
        <div className="mx-auto flex max-w-[760px] flex-col items-center px-6 pt-24 pb-[170px] text-center max-sm:pt-16 max-sm:pb-[120px]">
          <h2 className="type-h2">
            <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
          </h2>
          <p className="type-lead mt-4 max-w-[32em] text-on-frame-2">
            <T
              en="Share the spot and how many people. If someone looks unwell, call 112 first."
              hi="जगह और लोगों की संख्या बताइए। अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें।"
            />
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/report" className={frameMain}>
              <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
            </Link>
            <Link href="/night" className={frameGhost}>
              <T en="Replay a demo night" hi="डेमो रात देखें" />
            </Link>
          </div>
        </div>
      </NightFrame>
    </div>
  );
}
