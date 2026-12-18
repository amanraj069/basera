import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PrimaryLink, SecondaryLink, StrongLink } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { T } from "@/components/T";
import { ShelterMap } from "@/components/home/ShelterMap";
import { ReplayCard } from "@/components/home/ReplayCard";
import { RoleCards } from "@/components/home/RoleCards";
import { BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";

// The front door: what Basera does, the product running, and how to try it.
export default function Home() {
  return (
    <>
      <SiteHeader notice />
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

function Hero() {
  return (
    <Wrap className="pt-16 max-sm:pt-10">
      <h1 className="type-hero max-w-[13ch]">
        <T
          en={
            <>
              Find the free bed <span className="text-text-3">before the cold finds them.</span>
            </>
          }
          hi={
            <>
              खाली बिस्तर ढूँढिए, <span className="text-text-3">ठंड के पहुँचने से पहले।</span>
            </>
          }
        />
      </h1>
      <div className="mt-8 flex flex-wrap items-end gap-x-12 gap-y-6">
        <p className="type-lead max-w-[31em] flex-[1_1_420px] text-text-2">
          <T
            en="Basera plans the night for Delhi's winter rescue vans. A passerby shares a pin, code finds the nearest shelter with room, and nobody counts as sheltered until a caretaker confirms the bed."
            hi="बसेरा दिल्ली की सर्दियों में बचाव वैन के लिए रात की योजना बनाता है। राहगीर एक पिन भेजता है, कोड पास का खाली बिस्तर वाला आश्रय ढूँढता है, और जब तक देखभालकर्ता बिस्तर पक्का न करे, किसी को आश्रय में नहीं गिना जाता।"
          />
        </p>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2.5">
            <PrimaryLink href="/report" className="px-5 py-3">
              <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
            </PrimaryLink>
            <SecondaryLink href="/night" className="px-5 py-3">
              <T en="Replay a demo night" hi="डेमो रात देखें" />
            </SecondaryLink>
          </div>
          <p className="type-body-sm text-text-2">
            <T
              en="No sign up. No photos. Your pin is gone in 48 hours."
              hi="कोई साइन अप नहीं। कोई फ़ोटो नहीं। आपका पिन 48 घंटे में मिट जाता है।"
            />
          </p>
        </div>
      </div>
    </Wrap>
  );
}

function Product() {
  return (
    <div className="mx-auto mt-14 max-w-[1248px] px-6 max-sm:px-0">
      <div className="flex flex-wrap items-start gap-6 rounded-band bg-brand-tint p-10 max-md:p-5 max-sm:rounded-none">
        <ReplayCard />
        <figure className="m-0 min-w-0 flex-[1_1_300px] rounded-panel bg-surface p-5 shadow-float">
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
          <ShelterMap />
          <p className="type-body-sm mt-3 text-text-2">
            <T
              en="The beds exist. Getting the right person to a free one at 1 AM is the hard part."
              hi="बिस्तर मौजूद हैं। मुश्किल है रात 1 बजे सही व्यक्ति को खाली बिस्तर तक पहुँचाना।"
            />
          </p>
        </figure>
      </div>
    </div>
  );
}

function BuiltOn() {
  const names = [
    "Delhi shelter board",
    "Open-Meteo",
    "OpenStreetMap",
    "Amazon Location",
    "AWS Step Functions",
  ];
  return (
    <Wrap className="pt-10 text-center">
      <p className="type-body-sm text-text-2">
        <T
          en="Built only on real public data and clearly tagged demo nights"
          hi="सिर्फ़ असली सार्वजनिक आँकड़ों और साफ़ चिह्नित डेमो रातों पर बना"
        />
      </p>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-10 gap-y-2 text-[17px] font-[500] text-text-3">
        {names.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Wrap>
  );
}

const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`flex flex-wrap gap-7 rounded-panel bg-panel p-8 max-sm:p-6 ${className}`}>
    {children}
  </div>
);

const Mock = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div
    aria-hidden="true"
    className={`type-body-sm self-start rounded-[14px] bg-surface p-4 shadow-float ${className}`}
  >
    {children}
  </div>
);

function CardText({
  title,
  body,
  more,
  column = false,
}: {
  title: ReactNode;
  body: ReactNode;
  more?: ReactNode;
  column?: boolean;
}) {
  return (
    <div className={column ? "min-w-0" : "min-w-0 flex-[1_1_220px]"}>
      <h3 className="font-display text-[22px] leading-7 font-[600] tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 text-text-2">{body}</p>
      {more}
    </div>
  );
}

const Sim = () => <DataTag tag="SIMULATED" align="end" />;

function How() {
  return (
    <Wrap className="pt-[136px] max-sm:pt-24">
      <section id="how" aria-labelledby="how-title" className="scroll-mt-8">
        <div className="mx-auto max-w-[760px] text-center">
          <h2 id="how-title" className="type-h2">
            <T en="Everything one night needs." hi="एक रात के लिए जो चाहिए, सब।" />
          </h2>
          <p className="type-lead mt-4 text-text-2">
            <T
              en="From a passerby's pin to a confirmed bed, with every wait timed and every silence followed up."
              hi="राहगीर के पिन से पक्के बिस्तर तक। हर इंतज़ार का समय तय, और हर चुप्पी पर अगला कदम।"
            />
          </p>
        </div>
        <div className="mt-14 grid grid-cols-3 gap-4 max-lg:grid-cols-1">
          <Card className="col-span-2 max-lg:col-span-1">
            <CardText
              title={<T en="Share a pin in under a minute" hi="एक मिनट में पिन भेजिए" />}
              body={
                <T
                  en="A pin, a landmark and a head count. No sign up, no photos, gone in 48 hours."
                  hi="एक पिन, एक पहचान की जगह और कितने लोग। कोई साइन अप नहीं, कोई फ़ोटो नहीं, 48 घंटे में मिट जाता है।"
                />
              }
            />
            <Mock className="flex flex-[1_1_280px] flex-col gap-3">
              <div>
                <p className="mb-1.5 text-text-2">
                  <T en="Landmark" hi="पहचान की जगह" />
                </p>
                <p className="rounded-[8px] bg-panel px-3 py-2.5 text-text-3">
                  <T
                    en="For example, under the flyover near the bus stand"
                    hi="जैसे, बस स्टैंड के पास फ़्लाईओवर के नीचे"
                  />
                </p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">
                  <T en="People" hi="लोग" />
                </span>
                <span className="flex items-center gap-3.5">
                  <span className="flex size-8 items-center justify-center rounded-[8px] bg-panel">
                    −
                  </span>
                  <span className="font-mono text-[16px] font-[500]">1</span>
                  <span className="flex size-8 items-center justify-center rounded-[8px] bg-panel">
                    +
                  </span>
                </span>
              </div>
              <p className="rounded-control bg-brand py-2.5 text-center font-[500] text-on-brand">
                <T en="Send report" hi="सूचना भेजें" />
              </p>
            </Mock>
          </Card>

          <Card className="flex-col justify-between">
            <CardText
              column
              title={
                <T en="A briefing in Hindi, checked by code" hi="हिंदी ब्रीफ़िंग, कोड से जाँची हुई" />
              }
              body={
                <T
                  en="Nova Micro writes it and Polly reads it aloud. A number that is not in tonight's plan gets it rejected."
                  hi="Nova Micro लिखता है और Polly पढ़कर सुनाता है। आज की योजना से अलग कोई भी संख्या हो तो वह खारिज हो जाती है।"
                />
              }
            />
            <Mock className="w-full">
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
              <p className="mt-3 font-[500]">
                <T
                  en="Van 2, first stop Town Hall, Chandni Chowk. 1 person. Go back at 2 AM."
                  hi="वैन 2, पहला स्टॉप टाउन हॉल, चांदनी चौक। 1 व्यक्ति। रात 2 बजे दोबारा जाना है।"
                />
              </p>
              <p className="mt-2.5 flex flex-wrap items-center gap-2 font-[500] text-sheltered">
                <T en="Checked against tonight's numbers" hi="आज रात की संख्याओं से जाँचा गया" />
                <Sim />
              </p>
            </Mock>
          </Card>

          <Card className="flex-col justify-between">
            <CardText
              column
              title={<T en="One tap means one bed" hi="एक टैप, एक बिस्तर" />}
              body={
                <T
                  en="Caretakers set free beds at 22:00, then confirm each arrival. Only that counts as sheltered."
                  hi="देखभालकर्ता रात 10 बजे खाली बिस्तर दर्ज करते हैं, फिर हर आने वाले की पुष्टि करते हैं। सिर्फ़ वही आश्रय में गिना जाता है।"
                />
              }
            />
            <Mock className="w-full">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-[600]">Mori Gate Terminal 2</span>
                <Sim />
              </div>
              <p className="mt-0.5 mb-3.5 text-text-2">
                <T en="Van 1 is here with 2 people" hi="वैन 1 यहाँ 2 लोगों के साथ है" />
              </p>
              <p className="rounded-control bg-sheltered py-3 text-center text-[16px] font-[600] text-on-state">
                <T en="Bed given" hi="बिस्तर दिया" />
              </p>
            </Mock>
          </Card>

          <Card className="col-span-2 max-lg:col-span-1">
            <CardText
              title={<T en="Silence never stalls the night" hi="चुप्पी से रात नहीं रुकती" />}
              body={
                <T
                  en="If a shelter does not confirm, the van is sent to the next free bed. If that stalls too, the night officer gets an email."
                  hi="अगर आश्रय पुष्टि न करे, तो वैन अगले खाली बिस्तर पर भेजी जाती है। वहाँ भी रुके, तो रात के अफ़सर को ईमेल जाता है।"
                />
              }
            />
            <Mock className="flex flex-[1_1_300px] flex-col gap-3.5">
              <Step
                dot={
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-waiting" />
                }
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
                  <T
                    en="The night officer gets an email at once"
                    hi="रात के अफ़सर को तुरंत ईमेल जाता है"
                  />
                }
              />
            </Mock>
          </Card>

          <div className="col-span-2 flex flex-wrap gap-7 rounded-panel bg-ink p-8 text-on-ink max-lg:col-span-1 max-sm:p-6">
            <div className="min-w-0 flex-[1_1_240px]">
              <p className="type-body-sm text-on-ink-2">
                <T
                  en="After Premchand's story of one winter night, Poos ki Raat"
                  hi="प्रेमचंद की कहानी, पूस की रात"
                />
              </p>
              <h3 className="mt-1 font-display text-[22px] leading-7 font-[600] tracking-[-0.02em]">
                <T en="A no tonight is not a no forever" hi="आज की ना, हमेशा की ना नहीं" />
              </h3>
              <p className="mt-2 text-on-ink-2">
                <T
                  en="On severe nights the van goes back at 02:00 to everyone who said no, and leaves a blanket either way."
                  hi="बहुत ठंडी रातों में वैन रात 2 बजे हर उस व्यक्ति के पास दोबारा जाती है जिसने मना किया था, और हर हाल में कंबल छोड़ती है।"
                />
              </p>
            </div>
            <div aria-hidden="true" className="flex-[1_1_280px] self-center">
              <div className="type-mono flex justify-between text-[12px] text-on-ink-2">
                <span>22:00</span>
                <span>02:00</span>
                <span>04:00</span>
              </div>
              <div className="relative mt-1.5 h-7">
                <div className="absolute inset-x-0 top-[13px] h-0.5 bg-ink-raised" />
                <span className="absolute top-2 left-0 size-3 rounded-full bg-on-ink-2" />
                <span className="absolute top-1 left-[66.6%] size-5 -translate-x-1/2 rounded-full bg-on-ink" />
                <span className="absolute top-2 right-0 size-3 rounded-full bg-on-ink-2" />
              </div>
              <p className="type-body-sm mt-2.5 text-on-ink-2">
                <T
                  en="Revisit queued for everyone who said no at the first stop"
                  hi="पहले स्टॉप पर मना करने वाले हर व्यक्ति के लिए दोबारा जाना तय"
                />
              </p>
            </div>
          </div>

          <Card className="flex-col justify-between">
            <CardText
              column
              title={<T en="A morning view that teaches" hi="सुबह का नतीजा, जो कुछ सिखाए" />}
              body={
                <T
                  en="Who is inside, and where and why people said no."
                  hi="कौन अंदर है, और लोगों ने कहाँ और क्यों मना किया।"
                />
              }
            />
            <Mock className="w-full">
              <div className="flex justify-between">
                <span className="font-[600]">
                  <T en="Demo night" hi="डेमो रात" />
                </span>
                <Sim />
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div>
                  <p className="font-mono text-[26px] leading-8 font-[500]">2</p>
                  <p className="text-[13px] text-text-2">
                    <T en="sheltered" hi="आश्रय में" />
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[26px] leading-8 font-[500]">3</p>
                  <p className="text-[13px] text-text-2">
                    <T en="medical handoff" hi="मेडिकल मदद" />
                  </p>
                </div>
              </div>
              <p className="mt-2.5 text-[13px] leading-[19px] text-text-2">
                <T
                  en="Said no in Central Delhi: fear of theft, then belongings at the revisit."
                  hi="मध्य दिल्ली में मना किया: पहले चोरी का डर, फिर दोबारा जाने पर सामान।"
                />
              </p>
            </Mock>
          </Card>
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
    <div className="mx-auto max-w-[1248px] px-6 pt-[136px] max-sm:px-0 max-sm:pt-24">
      <section
        aria-labelledby="flow-title"
        className="rounded-band bg-ink px-12 py-16 text-on-ink max-md:px-6 max-md:py-12 max-sm:rounded-none"
      >
        <div className="flex flex-wrap items-end gap-x-12 gap-y-4">
          <h2 id="flow-title" className="type-h2 flex-[1_1_420px]">
            <T en="One night is one Step Functions run." hi="एक रात, एक Step Functions रन।" />
          </h2>
          <p className="flex-[1_1_320px] text-on-ink-2">
            <T
              en="Every wait for a person has a timeout, and every timeout has a next move. Nothing waits forever and nobody is dropped."
              hi="किसी व्यक्ति के हर इंतज़ार की समय सीमा है, और हर समय सीमा का अगला कदम। कुछ भी हमेशा नहीं रुकता और कोई छूटता नहीं।"
            />
          </p>
        </div>
        <ol className="mt-12 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {FLOW.map((f, i) => (
            <li key={f.name.en} className="rounded-[14px] bg-ink-raised px-[18px] py-4">
              <p className="type-mono text-[12px] text-on-ink-2">{i + 1}</p>
              <p className="mt-1.5 font-[600]">
                <T en={f.name.en} hi={f.name.hi} />
              </p>
              <p className="type-body-sm mt-0.5 text-on-ink-2">
                <T en={f.what.en} hi={f.what.hi} />
              </p>
              <p className="type-body-sm mt-2 text-on-ink">
                <T en={f.next.en} hi={f.next.hi} />
              </p>
            </li>
          ))}
        </ol>
        <div className="type-body-sm mt-7 flex flex-wrap justify-between gap-x-6 gap-y-3 text-on-ink-2">
          <p>
            <T
              en="Drawn from the deployed state machine in ap-south-1. Demo mode shortens each wait to 30 or 45 seconds."
              hi="ap-south-1 में लगी स्टेट मशीन से बना। डेमो में हर इंतज़ार 30 या 45 सेकंड का होता है।"
            />
          </p>
          <a
            href="https://github.com/amanraj069/basera"
            className="rounded-control font-[500] text-on-ink hover:underline"
          >
            <T en="Read the code on GitHub →" hi="GitHub पर कोड पढ़ें →" />
          </a>
        </div>
      </section>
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
    <Wrap className="pt-[136px] max-sm:pt-24">
      <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-8">
        <div className="mx-auto max-w-[780px] text-center">
          <h2 id="privacy-title" className="type-h2">
            <T en="They never agreed to be on a map." hi="उन्होंने नक्शे पर आने की हामी कभी नहीं भरी।" />
          </h2>
          <p className="type-lead mt-4 text-text-2">
            <T
              en="So Basera keeps almost nothing, and lets it go fast."
              hi="इसलिए बसेरा लगभग कुछ नहीं रखता, और जल्दी मिटा देता है।"
            />
          </p>
        </div>
        <div className="mt-12 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {PRIVACY.map((p) => (
            <div key={p.t.en} className="rounded-panel bg-panel p-7">
              <h3 className="text-[19px] leading-[25px] font-[600]">
                <T en={p.t.en} hi={p.t.hi} />
              </h3>
              <p className="mt-2 text-text-2">
                <T en={p.b.en} hi={p.b.hi} />
              </p>
            </div>
          ))}
        </div>
      </section>
    </Wrap>
  );
}

function TryIt() {
  return (
    <Wrap className="pt-[136px] max-sm:pt-24">
      <section
        aria-labelledby="try-title"
        className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1"
      >
        <div className="py-2 pr-2">
          <h2
            id="try-title"
            className="font-display text-[44px] leading-[1.06] font-[500] tracking-[-0.04em] max-sm:text-[34px]"
          >
            <T en="Run a night yourself." hi="खुद एक रात चलाइए।" />
          </h2>
          <p className="mt-3.5 text-text-2">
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
          </p>
        </div>
        <RoleCards />
      </section>
    </Wrap>
  );
}

function Closing() {
  return (
    <div className="mx-auto max-w-[1248px] px-6 pt-[136px] max-sm:px-0 max-sm:pt-24">
      <section className="rounded-band bg-brand-tint px-12 py-[72px] text-center max-md:px-6 max-sm:rounded-none">
        <h2 className="type-h2 mx-auto max-w-[14ch]">
          <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
        </h2>
        <p className="type-lead mx-auto mt-4 max-w-[32em] text-text-2">
          <T
            en="Share the spot and how many people. If someone looks unwell, call 112 first."
            hi="जगह और लोगों की संख्या बताइए। अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें।"
          />
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          <PrimaryLink href="/report" className="px-5 py-3">
            <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
          </PrimaryLink>
          <StrongLink href="/night" className="px-5 py-3">
            <T en="Replay a demo night" hi="डेमो रात देखें" />
          </StrongLink>
        </div>
      </section>
    </div>
  );
}
