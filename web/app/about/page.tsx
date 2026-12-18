"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DataTag } from "@/components/DataTag";
import { ErrorState } from "@/components/States";
import { T } from "@/components/T";
import type { Tag } from "@/lib/api";
import { useLang } from "@/lib/lang";
import { signInAs, signOut, useSession } from "@/lib/session";

const ROLES = [
  { id: "officer", user: "officer1", en: "Officer", hi: "अफ़सर", to: "/control" },
  { id: "crew", user: "crew1", en: "Crew", hi: "क्रू", to: "/crew" },
  { id: "caretaker", user: "caretaker1", en: "Caretaker", hi: "देखभालकर्ता", to: "/shelter" },
  { id: "public", user: null, en: "Public", hi: "आम लोग", to: "/tonight" },
] as const;

const STEPS = [
  {
    en: "From 18:00 the cold check reads Safdarjung and sets how hard tonight is. It never cancels the night.",
    hi: "शाम 6 बजे से ठंड की जाँच सफ़दरजंग का तापमान पढ़ती है और तय करती है कि रात कितनी कठिन है। यह रात को कभी रद्द नहीं करती।",
  },
  {
    en: "At 22:00 code groups tonight's reports into stops and sends each to the nearest shelter with a free bed, by drive time.",
    hi: "रात 10 बजे कोड आज की सूचनाओं को स्टॉप में बाँटता है और हर स्टॉप को गाड़ी के समय से सबसे पास के खाली बिस्तर वाले आश्रय से जोड़ता है।",
  },
  {
    en: "The night officer approves the plan. Each van crew accepts its run and hears a Hindi briefing that code has checked.",
    hi: "रात के अफ़सर योजना मंज़ूर करते हैं। हर वैन क्रू अपना रन स्वीकार करती है और कोड से जाँची हुई हिंदी ब्रीफ़िंग सुनती है।",
  },
  {
    en: "At each stop the crew marks picked up, refused with a blanket, or needs a doctor. Nobody is moved without a yes.",
    hi: "हर स्टॉप पर क्रू दर्ज करती है: गाड़ी में बैठाया, मना किया और कंबल दिया, या डॉक्टर चाहिए। हाँ के बिना कोई नहीं ले जाया जाता।",
  },
  {
    en: "The caretaker taps Bed given. Only then does the person count as sheltered. Silence reroutes the van, then escalates.",
    hi: "देखभालकर्ता बिस्तर दिया दबाते हैं। तभी वह व्यक्ति आश्रय में गिना जाता है। जवाब न आए तो वैन आगे भेजी जाती है, फिर मामला ऊपर जाता है।",
  },
  {
    en: "On severe nights the van goes back at 02:00 to everyone who said no. At 04:00 the night closes and the morning view is saved.",
    hi: "बहुत ठंडी रातों में वैन रात 2 बजे मना करने वालों के पास दोबारा जाती है। सुबह 4 बजे रात खत्म होती है और सुबह का नतीजा सेव होता है।",
  },
];

const DATA: { tag: Tag; en: string; hi: string }[] = [
  {
    tag: "REAL",
    en: "Shelters, capacity and past occupancy, from the Delhi shelter board's public pages, saved by the harvest.",
    hi: "आश्रय, क्षमता और पिछली भराई, दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों से, हार्वेस्ट द्वारा सेव।",
  },
  {
    tag: "LIVE",
    en: "Tonight's temperature from Open-Meteo, free beds a caretaker set tonight, and reports filed tonight.",
    hi: "Open-Meteo से आज रात का तापमान, देखभालकर्ता के आज दर्ज खाली बिस्तर, और आज रात की सूचनाएँ।",
  },
  {
    tag: "ESTIMATE",
    en: "Free beds before a caretaker sets them, and drive times from Amazon Location.",
    hi: "देखभालकर्ता के दर्ज करने से पहले के खाली बिस्तर, और Amazon Location से गाड़ी का समय।",
  },
  {
    tag: "AI WRITTEN",
    en: "Only the crew briefing, written by Amazon Nova Micro and checked number by number by code.",
    hi: "सिर्फ़ क्रू की ब्रीफ़िंग, जिसे Amazon Nova Micro लिखता है और कोड हर संख्या जाँचता है।",
  },
  {
    tag: "SIMULATED",
    en: "Every person, report and night in a demo. Demo screens also carry a banner.",
    hi: "डेमो का हर व्यक्ति, हर सूचना और हर रात। डेमो स्क्रीन पर एक पट्टी भी रहती है।",
  },
];

const LIMITS = [
  {
    en: "Basera has no tie up with DUSIB or any government body. It uses their public pages as data only.",
    hi: "बसेरा का DUSIB या किसी सरकारी संस्था से कोई जुड़ाव नहीं है। यह उनके सार्वजनिक पेज सिर्फ़ आँकड़ों के लिए इस्तेमाल करता है।",
  },
  {
    en: "No rescue team uses Basera yet. It is a working prototype.",
    hi: "कोई बचाव दल अभी बसेरा इस्तेमाल नहीं करता। यह एक चालू प्रोटोटाइप है।",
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
  const router = useRouter();
  const lang = useLang();
  const { session, ready } = useSession();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  async function pick(r: (typeof ROLES)[number]) {
    setErr(false);
    if (!r.user) {
      signOut();
      router.push(r.to);
      return;
    }
    setBusy(r.id);
    try {
      await signInAs(r.user);
      router.push(r.to);
    } catch {
      setErr(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-[720px] flex-col gap-16 px-4 pt-14">
        <div className="flex flex-col gap-4">
          <h1 className="type-display">
            <T en="How Basera works" hi="बसेरा कैसे काम करता है" />
          </h1>
          <p className="type-lead text-text-2">
            <T
              en="Basera gets people sleeping outside on cold Delhi nights into a free shelter bed. It counts someone as sheltered only when the shelter's caretaker confirms the bed."
              hi="बसेरा दिल्ली की ठंडी रातों में बाहर सो रहे लोगों को आश्रय के खाली बिस्तर तक पहुँचाता है। कोई तभी आश्रय में गिना जाता है जब आश्रय के देखभालकर्ता बिस्तर पक्का करते हैं।"
            />
          </p>
        </div>

        <section id="try" aria-labelledby="try-label" className="flex scroll-mt-8 flex-col gap-3">
          <h2 id="try-label" className="type-title">
            <T en="Try a role" hi="कोई भूमिका आज़माएँ" />
          </h2>
          <p className="text-text-2">
            <T
              en="Each role signs in as a seeded demo account. Nothing to type."
              hi="हर भूमिका एक तैयार डेमो खाते से साइन इन करती है। कुछ टाइप नहीं करना।"
            />
          </p>
          <div
            role="group"
            aria-label={lang === "hi" ? "कोई भूमिका आज़माएँ" : "Try a role"}
            data-ready={ready ? "true" : undefined}
            className="grid grid-cols-4 gap-1 rounded-[10px] border border-line bg-surface p-1 shadow-xs max-sm:grid-cols-2"
          >
            {ROLES.map((r) => {
              const on = r.user ? session?.user === r.user : !session;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={on}
                  disabled={busy !== null}
                  onClick={() => void pick(r)}
                  className={`type-body-sm min-h-10 rounded-[7px] px-2 font-[500] transition-colors duration-[120ms] ease-basera ${
                    on ? "bg-text text-bg" : "text-text-2 hover:bg-panel hover:text-text"
                  }`}
                >
                  {busy === r.id ? (
                    <T en="Signing in" hi="साइन इन हो रहा है" />
                  ) : (
                    <T en={r.en} hi={r.hi} />
                  )}
                </button>
              );
            })}
          </div>
          {session && (
            <p className="type-body-sm text-text-2">
              <T en="Signed in as" hi="साइन इन:" />{" "}
              <span className="font-mono">{session.user}</span>
            </p>
          )}
          {err && (
            <ErrorState>
              <T
                en="Sign in did not work. The demo accounts may be offline. Try again in a minute."
                hi="साइन इन नहीं हुआ। डेमो खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।"
              />
            </ErrorState>
          )}
        </section>

        <section aria-labelledby="night-label" className="flex flex-col gap-4">
          <h2 id="night-label" className="type-title">
            <T en="How a night runs" hi="एक रात कैसे चलती है" />
          </h2>
          <ol className="card flex flex-col overflow-hidden">
            {STEPS.map((s, i) => (
              <li key={s.en} className="flex gap-4 border-b border-line px-5 py-4 last:border-b-0">
                <span className="type-mono font-[500] text-text-3">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <T en={s.en} hi={s.hi} />
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="data" aria-labelledby="data-label" className="flex scroll-mt-8 flex-col gap-4">
          <h2 id="data-label" className="type-title">
            <T en="Where the numbers come from" hi="आँकड़े कहाँ से आते हैं" />
          </h2>
          <p className="text-text-2">
            <T
              en="Every number on Basera carries one of these tags. Code decides every number."
              hi="बसेरा की हर संख्या पर इनमें से एक टैग होता है। हर संख्या कोड तय करता है।"
            />
          </p>
          <dl className="card flex flex-col px-5">
            {DATA.map((d) => (
              <div
                key={d.tag}
                className="grid grid-cols-[120px_1fr] gap-4 border-b border-line py-4 last:border-b-0 max-sm:grid-cols-1 max-sm:gap-2"
              >
                <dt>
                  <DataTag tag={d.tag} />
                </dt>
                <dd>
                  <T en={d.en} hi={d.hi} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="limits-label" className="flex flex-col gap-4">
          <h2 id="limits-label" className="type-title">
            <T en="Limits, said plainly" hi="सीमाएँ, साफ़ शब्दों में" />
          </h2>
          <ul className="card flex flex-col gap-2 p-5">
            {LIMITS.map((l) => (
              <li key={l.en} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 bg-text-2" />
                <span>
                  <T en={l.en} hi={l.hi} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
