"use client";

import { CONTAINER, PageHead, SideSection } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoleGrid } from "@/components/Roles";
import { Icon, type IconName } from "@/components/icons/Icon";
import { ServiceChips } from "@/components/home/Services";
import { T, W } from "@/components/T";
import type { Tag } from "@/lib/api";
import type { Words } from "@/lib/lang";

const STEPS: { at: string; services: string[]; en: string; hi: string }[] = [
  {
    at: "18:00",
    services: [],
    en: "The cold check reads Safdarjung and sets how hard tonight is. It never cancels the night.",
    hi: "ठंड की जाँच सफ़दरजंग का तापमान पढ़ती है और तय करती है कि रात कितनी कठिन है। यह रात को कभी रद्द नहीं करती।",
  },
  {
    at: "22:00",
    services: ["location", "dynamodb"],
    en: "Code groups tonight's reports into stops and sends each to the nearest shelter with a free bed, by drive time.",
    hi: "कोड आज की सूचनाओं को स्टॉप में बाँटता है और हर स्टॉप को गाड़ी के समय से सबसे पास के खाली बिस्तर वाले आश्रय से जोड़ता है।",
  },
  {
    at: "22:30",
    services: ["step-functions", "bedrock", "polly"],
    en: "The night officer approves the plan. Each van crew accepts its run and hears a Hindi briefing that code has checked.",
    hi: "रात के अफ़सर योजना मंज़ूर करते हैं। हर वैन क्रू अपना रन स्वीकार करती है और कोड से जाँची हुई हिंदी ब्रीफ़िंग सुनती है।",
  },
  {
    at: "23:00",
    services: ["step-functions"],
    en: "At each stop the crew marks picked up, refused with a blanket, or needs a doctor. Nobody is moved without a yes.",
    hi: "हर स्टॉप पर क्रू दर्ज करती है: गाड़ी में बैठाया, मना किया और कंबल दिया, या डॉक्टर चाहिए। हाँ के बिना कोई नहीं ले जाया जाता।",
  },
  {
    at: "23:40",
    services: ["step-functions", "sns"],
    en: "The caretaker taps Bed given. Only then does the person count as sheltered. Silence reroutes the van, then escalates.",
    hi: "देखभालकर्ता बिस्तर दिया दबाते हैं। तभी वह व्यक्ति आश्रय में गिना जाता है। जवाब न आए तो वैन आगे भेजी जाती है, फिर मामला ऊपर जाता है।",
  },
  {
    at: "02:00",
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

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageHead
          eyebrow={<T en="About" hi="परिचय" />}
          title={<T en="How Basera works" hi="बसेरा कैसे काम करता है" />}
          lead={
            <T
              en="Basera gets people sleeping outside on cold Delhi nights into a free shelter bed. It counts someone as sheltered only when the shelter's caretaker confirms the bed."
              hi="बसेरा दिल्ली की ठंडी रातों में बाहर सो रहे लोगों को आश्रय के खाली बिस्तर तक पहुँचाता है। कोई तभी आश्रय में गिना जाता है जब आश्रय के देखभालकर्ता बिस्तर पक्का करते हैं।"
            />
          }
        />
        <div className={CONTAINER}>
          <SideSection
            id="why"
            labelId="why-label"
            title={<T en="Why Basera exists" hi="बसेरा क्यों है" />}
          >
            <p className="type-lead max-w-[34em] text-text-2">
              <T
                en="Delhi has 382 night shelters and more than 20,000 beds, yet people still sleep outside on the coldest nights. The beds exist. What is missing is a fast, honest way to get one person to one free bed before the cold does."
                hi="दिल्ली में 382 रैन बसेरे और 20,000 से ज़्यादा बिस्तर हैं, फिर भी सबसे ठंडी रातों में लोग बाहर सोते हैं। बिस्तर मौजूद हैं। कमी है एक तेज़ और सच्चे तरीके की, जो ठंड से पहले एक इंसान को एक खाली बिस्तर तक पहुँचाए।"
              />
            </p>
          </SideSection>

          <SideSection
            id="night"
            labelId="night-label"
            title={<T en="How a night runs" hi="एक रात कैसे चलती है" />}
            sub={<T en="From 22:00 to 04:00, every night." hi="रात 10 बजे से सुबह 4 बजे तक, हर रात।" />}
          >
            <ol className="card flex flex-col overflow-hidden">
              {STEPS.map((s) => (
                <li
                  key={s.at}
                  className="grid grid-cols-[64px_1fr] gap-4 border-b border-line px-5 py-4 last:border-b-0"
                >
                  <span className="type-mono pt-0.5 text-text-3">{s.at}</span>
                  <span className="flex flex-col gap-3">
                    <span className="type-body">
                      <T en={s.en} hi={s.hi} />
                    </span>
                    {s.services.length > 0 && <ServiceChips ids={s.services} />}
                  </span>
                </li>
              ))}
            </ol>
          </SideSection>

          <SideSection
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
            <RoleGrid />
          </SideSection>

          <SideSection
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
            <dl className="card flex flex-col px-5">
              {DATA.map((d) => (
                <div
                  key={d.tag}
                  className="grid grid-cols-[180px_1fr] gap-4 border-b border-line py-4 last:border-b-0 max-sm:grid-cols-1 max-sm:gap-2"
                >
                  <dt className="type-heading flex items-center gap-2.5">
                    <Icon name={d.icon} size={20} className="text-text-2" />
                    <W w={d.name} />
                  </dt>
                  <dd className="type-body text-text-2">
                    <T en={d.en} hi={d.hi} />
                  </dd>
                </div>
              ))}
            </dl>
          </SideSection>

          <SideSection
            labelId="limits-label"
            title={<T en="Limits, said plainly" hi="सीमाएँ, साफ़ शब्दों में" />}
          >
            <ul className="card flex flex-col gap-3 p-5">
              {LIMITS.map((l) => (
                <li key={l.en} className="type-body flex gap-3">
                  <Icon name="info" size={20} className="mt-[3px] text-text-3" />
                  <span>
                    <T en={l.en} hi={l.hi} />
                  </span>
                </li>
              ))}
            </ul>
          </SideSection>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
