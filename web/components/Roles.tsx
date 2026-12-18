"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signInAs } from "@/lib/session";
import type { Words } from "@/lib/lang";
import { Icon, IconTile, type IconName } from "./icons/Icon";
import { Arrow } from "./Arrow";
import { Spinner, buttonClass } from "./Buttons";
import { T, W } from "./T";

export interface TeamRole {
  user: string;
  to: string;
  icon: IconName;
  name: Words;
  what: Words;
}

// Each team screen opens with a ready made account. Nothing to type.
export const ROLES: TeamRole[] = [
  {
    user: "officer1",
    to: "/control",
    icon: "officer",
    name: { en: "Night officer", hi: "रात के अफ़सर" },
    what: {
      en: "Approve the plan and watch every stop and timer.",
      hi: "योजना मंज़ूर करें और हर स्टॉप और टाइमर देखें।",
    },
  },
  {
    user: "crew1",
    to: "/crew",
    icon: "van",
    name: { en: "Van crew", hi: "वैन क्रू" },
    what: {
      en: "Hear the Hindi briefing and mark each pickup.",
      hi: "हिंदी ब्रीफ़िंग सुनें और हर पिकअप दर्ज करें।",
    },
  },
  {
    user: "caretaker1",
    to: "/shelter",
    icon: "caretaker",
    name: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    what: {
      en: "Set free beds, then one tap for each arrival.",
      hi: "खाली बिस्तर दर्ज करें, फिर हर आने वाले के लिए एक टैप।",
    },
  },
  {
    user: "volunteer1",
    to: "/volunteer",
    icon: "blanket",
    name: { en: "Volunteer", hi: "स्वयंसेवक" },
    what: {
      en: "Claim a bundle of blankets and carry it to a shelter.",
      hi: "कंबलों का एक बंडल लें और उसे रैन बसेरे तक पहुँचाएँ।",
    },
  },
];

export const PASSERBY = {
  to: "/report",
  icon: "passerby" as IconName,
  name: { en: "Passerby", hi: "राहगीर" },
  what: {
    en: "Share where someone sleeps, in under a minute.",
    hi: "कोई कहाँ सो रहा है, एक मिनट से कम में बताइए।",
  },
};

const FAILED: Words = {
  en: "Sign in did not work. The accounts may be offline. Try again in a minute.",
  hi: "साइन इन नहीं हुआ। खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।",
};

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

// The hero's row of team screens, as quiet links on the night frame.
export function RoleLinks({ center = false }: { center?: boolean }) {
  const { open, busy, failed } = useRoleOpener();
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 ${center ? "justify-center" : ""}`}
    >
      <p className="type-caption text-on-frame-2">
        <T en="Open a team screen, no sign up" hi="टीम की स्क्रीन खोलें, साइन अप नहीं" />
      </p>
      <div className={`flex flex-wrap gap-2 max-sm:gap-1.5 ${center ? "justify-center" : ""}`}>
        {ROLES.map((r) => (
          <button
            key={r.user}
            type="button"
            disabled={busy !== null}
            onClick={() => void open(r.user, r.to)}
            className="group type-body-sm inline-flex h-9 items-center gap-2 rounded-full border border-frame-line bg-white/[0.03] pr-3.5 pl-3 text-on-frame transition-[background-color,border-color,transform] max-sm:px-3 duration-150 hover:border-white/25 hover:bg-white/[0.07] active:scale-[0.97] disabled:opacity-50"
          >
            {busy === r.user ? (
              <Spinner />
            ) : (
              <Icon name={r.icon} size={16} className="text-on-frame-2 max-sm:hidden" />
            )}
            <T fixed en={r.name.en} hi={r.name.hi} />
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="type-caption text-on-frame-2">
          <W w={FAILED} />
        </p>
      )}
    </div>
  );
}

// A 2 by 2 grid of role cards, for About and the sign in gate.
export function RoleGrid({ testid }: { testid?: string }) {
  const { open, busy, failed } = useRoleOpener();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Try a role"
        data-ready={ready}
        data-testid={testid}
        className="grid grid-cols-2 gap-4 max-sm:grid-cols-1"
      >
        {ROLES.map((r) => (
          <button
            key={r.user}
            type="button"
            aria-label={r.name.en}
            disabled={busy !== null}
            onClick={() => void open(r.user, r.to)}
            className={`card card-link group flex flex-col items-start gap-4 p-6 text-left ${
              busy && busy !== r.user ? "opacity-40" : ""
            }`}
          >
            <IconTile name={r.icon} />
            <span className="flex flex-col gap-1">
              <span className="type-heading">
                <W w={r.name} />
              </span>
              <span className="type-body-sm text-text-2">
                <W w={r.what} />
              </span>
            </span>
            <span className={`${buttonClass("secondary", "sm")} mt-auto`}>
              {busy === r.user ? <Spinner /> : null}
              <T fixed en="Open" hi="खोलें" />
              {busy === r.user ? null : <Arrow />}
            </span>
          </button>
        ))}
        <Link
          href={PASSERBY.to}
          className="card card-link group flex flex-col items-start gap-4 p-6 text-left"
        >
          <IconTile name={PASSERBY.icon} />
          <span className="flex flex-col gap-1">
            <span className="type-heading">
              <W w={PASSERBY.name} />
            </span>
            <span className="type-body-sm text-text-2">
              <W w={PASSERBY.what} />
            </span>
          </span>
          <span className={`${buttonClass("secondary", "sm")} mt-auto`}>
            <T fixed en="Open" hi="खोलें" />
            <Arrow />
          </span>
        </Link>
      </div>
      {failed && (
        <p role="alert" className="type-body-sm text-text-2">
          <W w={FAILED} />
        </p>
      )}
    </div>
  );
}

// The header's Team sign in menu: four roles with their icons.
export function RoleMenu() {
  const { open, busy, failed } = useRoleOpener();
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shown) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)
      )
        setShown(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [shown]);

  const row =
    "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left transition-colors duration-150 hover:bg-surface-sunken disabled:opacity-50";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={shown}
        aria-haspopup="menu"
        onClick={() => setShown((s) => !s)}
        className={`${buttonClass("ghost", "sm")} w-[118px] px-2.5 text-text-2 hover:text-text`}
      >
        <T fixed en="Team sign in" hi="टीम साइन इन" />
        <Icon
          name="chevron-down"
          size={16}
          className={`text-text-2 transition-transform duration-150 ${shown ? "rotate-180" : ""}`}
        />
      </button>
      {shown && (
        <div
          role="menu"
          className="absolute top-full right-0 z-40 mt-2 w-[288px] rounded-panel border border-line bg-surface p-1.5 shadow-md"
        >
          {ROLES.map((r) => (
            <button
              key={r.user}
              role="menuitem"
              type="button"
              disabled={busy !== null}
              onClick={() => void open(r.user, r.to)}
              className={row}
            >
              <span className="text-text-2">
                {busy === r.user ? <Spinner /> : <Icon name={r.icon} size={20} />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="type-label">
                  <W w={r.name} />
                </span>
                <span className="type-caption text-text-3">
                  <W w={r.what} />
                </span>
              </span>
            </button>
          ))}
          <Link role="menuitem" href={PASSERBY.to} className={row} onClick={() => setShown(false)}>
            <span className="text-text-2">
              <Icon name={PASSERBY.icon} size={20} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="type-label">
                <W w={PASSERBY.name} />
              </span>
              <span className="type-caption text-text-3">
                <W w={PASSERBY.what} />
              </span>
            </span>
          </Link>
          <p className="type-caption border-t border-line px-3 pt-2.5 pb-1.5 text-text-3">
            {failed ? (
              <W w={FAILED} />
            ) : (
              <T
                en="Opens with a ready made account. No sign up."
                hi="तैयार खाते से खुलता है। साइन अप नहीं।"
              />
            )}
          </p>
        </div>
      )}
    </div>
  );
}
