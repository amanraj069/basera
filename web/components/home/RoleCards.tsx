"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInAs } from "@/lib/session";
import { T } from "../T";
import { Spotlight } from "../Spotlight";

const ROLES = [
  {
    user: "officer1",
    to: "/control",
    name: { en: "Night officer", hi: "रात के अफ़सर" },
    what: {
      en: "Approve the plan and watch every stop and timer.",
      hi: "योजना मंज़ूर करें और हर स्टॉप और टाइमर देखें।",
    },
    go: { en: "Open the control room →", hi: "कंट्रोल रूम खोलें →" },
  },
  {
    user: "crew1",
    to: "/crew",
    name: { en: "Van crew", hi: "वैन क्रू" },
    what: {
      en: "Hear the Hindi briefing and mark each pickup.",
      hi: "हिंदी ब्रीफ़िंग सुनें और हर पिकअप दर्ज करें।",
    },
    go: { en: "Open as crew →", hi: "क्रू के रूप में खोलें →" },
  },
  {
    user: "caretaker1",
    to: "/shelter",
    name: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    what: {
      en: "Set free beds, then one tap for each arrival.",
      hi: "खाली बिस्तर दर्ज करें, फिर हर आने वाले के लिए एक टैप।",
    },
    go: { en: "Open as caretaker →", hi: "देखभालकर्ता के रूप में खोलें →" },
  },
];

const card =
  "flex h-full min-h-[196px] w-full flex-col justify-between gap-6 rounded-panel p-6 text-left";

// Each role opens with a seeded demo login. Nothing to type.
export function RoleCards() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function open(user: string, to: string) {
    setFailed(false);
    setBusy(user);
    try {
      await signInAs(user);
      router.push(to);
    } catch {
      setFailed(true);
      setBusy(null);
    }
  }

  return (
    <>
      {ROLES.map((r) => (
        <Spotlight key={r.user} className="lift">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void open(r.user, r.to)}
            className={`${card} disabled:opacity-70`}
          >
            <span>
              <span className="type-heading block">
                <T en={r.name.en} hi={r.name.hi} />
              </span>
              <span className="mt-1 block text-text-2">
                <T en={r.what.en} hi={r.what.hi} />
              </span>
            </span>
            <span className="font-[500] text-brand">
              {busy === r.user ? (
                <T en="Signing in" hi="साइन इन हो रहा है" />
              ) : (
                <T en={r.go.en} hi={r.go.hi} />
              )}
            </span>
          </button>
        </Spotlight>
      ))}
      <Spotlight className="lift">
        <Link href="/report" className={card}>
          <span>
            <span className="type-heading block">
              <T en="Passerby" hi="राहगीर" />
            </span>
            <span className="mt-1 block text-text-2">
              <T
                en="Share where someone sleeps, in under a minute."
                hi="कोई कहाँ सो रहा है, एक मिनट से कम में बताइए।"
              />
            </span>
          </span>
          <span className="font-[500] text-brand">
            <T en="Share a location →" hi="जगह बताइए →" />
          </span>
        </Link>
      </Spotlight>
      <Link
        href="/night"
        className={`${card} col-span-2 border border-frame-line bg-frame max-sm:col-span-1 text-on-frame transition-transform duration-200 hover:-translate-y-px`}
      >
        <span>
          <span className="type-heading block">
            <T en="Whole night replay" hi="पूरी रात का रीप्ले" />
          </span>
          <span className="mt-1 block text-on-frame-2">
            <T
              en="Step through a saved demo night from 22:00 to the morning view."
              hi="सेव की गई डेमो रात को रात 10 बजे से सुबह के नतीजे तक देखें।"
            />
          </span>
        </span>
        <span className="font-[500]">
          <T en="Replay a demo night →" hi="डेमो रात देखें →" />
        </span>
      </Link>
      {failed && (
        <p role="alert" className="type-body-sm text-escalated col-span-full">
          <T
            en="Sign in did not work. The demo accounts may be offline. Try again in a minute."
            hi="साइन इन नहीं हुआ। डेमो खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।"
          />
        </p>
      )}
    </>
  );
}
