"use client";

import type { Tag } from "@/lib/api";
import { useLang, type Words } from "@/lib/lang";
import { T } from "./T";

// Hindi for each source line used on the screens.
const SOURCE_HI: Record<string, string> = {
  "A saved night replayed from its events. People and reports are simulated.":
    "एक सेव की गई रात, उसकी घटनाओं से दोबारा चलाई गई। लोग और सूचनाएँ सिम्युलेटेड हैं।",
  "A simulated night saved when it closed": "एक सिम्युलेटेड रात, खत्म होने पर सेव की गई",
  "A real night saved when it closed": "एक असली रात, खत्म होने पर सेव की गई",
  "Built by Basera from tonight's reports and free beds":
    "आज रात की सूचनाओं और खाली बिस्तरों से बसेरा ने बनाई",
  "Capacity minus the last night reported on the Delhi shelter board public occupancy page":
    "क्षमता में से दिल्ली आश्रय बोर्ड के सार्वजनिक भराई पेज पर बताई पिछली रात घटाकर",
  "Confirmed at this shelter tonight": "आज रात इस आश्रय पर पक्का किया गया",
  "Counted by the crew at the stop": "स्टॉप पर क्रू ने गिना",
  "Counted from tonight's refused stops when the night closed":
    "रात खत्म होने पर आज के मना वाले स्टॉप से गिना गया",
  "Counted from tonight's reports": "आज रात की सूचनाओं से गिना गया",
  "Counted from tonight's stops when the night closed": "रात खत्म होने पर आज के स्टॉप से गिना गया",
  "Drive time by car from Amazon Location": "Amazon Location से कार का समय",
  "Drive times by car from Amazon Location, worked out once tonight":
    "Amazon Location से कार का समय, आज रात एक बार निकाला गया",
  "Drive times by car from Amazon Location, worked out when the plan was built":
    "Amazon Location से कार का समय, योजना बनते समय निकाला गया",
  "Every shelter on the Delhi shelter board's public pages, saved by the harvest":
    "दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों का हर आश्रय, हार्वेस्ट द्वारा सेव",
  "Free beds are ESTIMATE unless a caretaker set tonight's number, which is LIVE. Each square's label names its tag. People are counted from tonight's reports.":
    "खाली बिस्तर ESTIMATE हैं, जब तक देखभालकर्ता आज की संख्या न दर्ज करें, तब वे LIVE हैं। हर चौकोर का लेबल उसका टैग बताता है। लोग आज रात की सूचनाओं से गिने जाते हैं।",
  "People per stop, counted from tonight's reports": "हर स्टॉप पर लोग, आज रात की सूचनाओं से गिने गए",
  "Reported on the public page tonight. Only your crew sees this pin.":
    "आज रात सार्वजनिक पेज पर बताया गया। यह पिन सिर्फ़ आपकी क्रू देखती है।",
  "Reports filed on this page tonight": "आज रात इस पेज पर भेजी गई सूचनाएँ",
  "Sanctioned capacity on the Delhi shelter board public pages":
    "दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों पर मंज़ूर क्षमता",
  "Stops in tonight's approved plan": "आज रात की मंज़ूर योजना के स्टॉप",
  "Written by Amazon Nova Micro from tonight's facts, then every number checked by code":
    "आज रात के तथ्यों से Amazon Nova Micro ने लिखा, फिर कोड ने हर संख्या जाँची",
  "Written by code from tonight's facts": "आज रात के तथ्यों से कोड ने लिखा",
  "Free beds set by each shelter's caretaker tonight": "हर आश्रय के देखभालकर्ता ने आज रात दर्ज किए",
  "Worked out from the Delhi shelter board public occupancy pages":
    "दिल्ली आश्रय बोर्ड के सार्वजनिक भराई पेजों से निकाला गया",
};

const wordsOf = (s: string | Words): Words =>
  typeof s === "string" ? { en: s, hi: SOURCE_HI[s] ?? s } : s;

// Shows where a number came from. Hover or focus shows the source.
export function DataTag({
  tag,
  source,
  align = "start",
}: {
  tag: Tag;
  source?: string | Words;
  // "end" opens the source to the left, for tags near the right edge.
  align?: "start" | "end";
}) {
  const lang = useLang();
  const live = tag === "LIVE";
  const words = source ? wordsOf(source) : null;
  return (
    <span className="group relative inline-flex align-middle">
      <span
        tabIndex={words ? 0 : undefined}
        aria-label={words ? `${tag}. ${words[lang]}` : tag}
        className={`type-tag inline-flex items-center gap-1 rounded-tag px-1.5 py-0.5 whitespace-nowrap ${
          live ? "bg-sheltered-tint text-sheltered" : "bg-brand-tint text-brand"
        }`}
      >
        {live && <span aria-hidden="true" className="inline-block size-1.5 bg-sheltered" />}
        {tag}
      </span>
      {words && (
        <span
          role="tooltip"
          className={`type-body-sm pointer-events-none absolute top-full z-20 mt-1 hidden w-64 max-w-[calc(100vw-32px)] rounded-control border border-line bg-surface p-3 text-text-2 normal-case shadow-float group-focus-within:block group-hover:block ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          <T en={words.en} hi={words.hi} />
        </span>
      )}
    </span>
  );
}
