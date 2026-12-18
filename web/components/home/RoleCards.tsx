"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInAs } from "@/lib/session";
import { T } from "../T";
import { Spotlight } from "../Spotlight";
import { Arrow } from "../Arrow";

const ROLES = [
  {
    user: "officer1",
    to: "/control",
    name: { en: "Night officer", hi: "रात के अफ़सर" },
    what: {
      en: "Approve the plan and watch every stop and timer.",
      hi: "योजना मंज़ूर करें और हर स्टॉप और टाइमर देखें।",
    },
    go: { en: "Open the control room", hi: "कंट्रोल रूम खोलें" },
  },
  {
    user: "crew1",
    to: "/crew",
    name: { en: "Van crew", hi: "वैन क्रू" },
    what: {
      en: "Hear the Hindi briefing and mark each pickup.",
      hi: "हिंदी ब्रीफ़िंग सुनें और हर पिकअप दर्ज करें।",
    },
    go: { en: "Open as crew", hi: "क्रू के रूप में खोलें" },
  },
  {
    user: "caretaker1",
    to: "/shelter",
    name: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    what: {
      en: "Set free beds, then one tap for each arrival.",
      hi: "खाली बिस्तर दर्ज करें, फिर हर आने वाले के लिए एक टैप।",
    },
    go: { en: "Open as caretaker", hi: "देखभालकर्ता के रूप में खोलें" },
  },
];

const card =
  "group flex h-full min-h-[176px] w-full flex-col justify-between gap-6 rounded-panel p-6 text-left";

// Each role opens with a ready made account. Nothing to type.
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
            <span className="inline-flex items-center gap-1.5 font-[500] text-brand">
              {busy === r.user ? (
                <T en="Signing in" hi="साइन इन हो रहा है" />
              ) : (
                <>
                  <T en={r.go.en} hi={r.go.hi} />
                  <Arrow />
                </>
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
          <span className="inline-flex items-center gap-1.5 font-[500] text-brand">
            <T en="Share a location" hi="जगह बताइए" />
            <Arrow />
          </span>
        </Link>
      </Spotlight>
      {failed && (
        <p role="alert" className="type-body-sm text-escalated col-span-full">
          <T
            en="Sign in did not work. The accounts may be offline. Try again in a minute."
            hi="साइन इन नहीं हुआ। खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।"
          />
        </p>
      )}
    </>
  );
}

// Signs in with a ready made account, then opens that role's screen.
export function useRoleOpener() {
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
  return { open, busy, failed };
}

// The same three team screens as small links, for the closing panel.
export function RoleLinks() {
  const { open, busy, failed } = useRoleOpener();

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="type-body-sm text-on-frame-2">
        <T en="Or open a team screen, no sign up" hi="या कोई टीम स्क्रीन खोलिए, बिना साइन अप" />
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {ROLES.map((r) => (
          <button
            key={r.user}
            type="button"
            disabled={busy !== null}
            onClick={() => void open(r.user, r.to)}
            className="group type-body-sm inline-flex min-h-9 items-center gap-1.5 rounded-full border border-frame-line bg-[rgba(255,255,255,0.04)] px-3.5 font-[500] text-on-frame transition-[background-color,border-color,transform] duration-150 hover:border-[rgba(255,255,255,0.24)] hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.97] disabled:opacity-60"
          >
            {busy === r.user ? (
              <T fixed en="Signing in" hi="साइन इन हो रहा है" />
            ) : (
              <T fixed en={r.name.en} hi={r.name.hi} />
            )}
            <Arrow />
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="type-body-sm text-on-frame-2">
          <T
            en="Sign in did not work. The accounts may be offline. Try again in a minute."
            hi="साइन इन नहीं हुआ। खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।"
          />
        </p>
      )}
    </div>
  );
}
