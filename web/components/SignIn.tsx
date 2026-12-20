"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ROLES, PASSERBY, useRoleOpener } from "./Roles";
import type { Words } from "@/lib/lang";
import { Icon } from "./icons/Icon";
import { Arrow } from "./Arrow";
import { Spinner } from "./Buttons";
import { T, W } from "./T";
import { SignInScene } from "./SignInScene";

// Keeps each half lined up with the 1200 container of the other pages.
const EDGE_L = "pl-[max(24px,calc((100vw-1200px)/2+24px))]";
const EDGE_R = "pr-[max(24px,calc((100vw-1200px)/2+24px))]";
const ROW =
  "group flex min-h-16 w-full items-center gap-4 px-1 py-4 text-left transition-[opacity,background-color] duration-150 hover:bg-surface-sunken/60";
// Two words on what each role does, beside its name.
const SHORT: Record<string, Words> = {
  officer1: { en: "Runs the night", hi: "रात चलाते हैं" },
  crew1: { en: "Drives to each stop", hi: "हर स्टॉप तक जाते हैं" },
  caretaker1: { en: "Sets tonight's free beds", hi: "आज रात के खाली बिस्तर दर्ज करते हैं" },
  volunteer1: { en: "Carries blankets", hi: "कंबल पहुँचाते हैं" },
};

// The sign in screen: the drawing on the left, the ready made accounts on
// the right. Nothing to type.
export function SignInPanel({ note }: { note?: ReactNode }) {
  const { open, busy, failed } = useRoleOpener();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="grid min-h-[calc(100dvh-65px)] grid-cols-2 max-lg:grid-cols-1 max-lg:grid-rows-[auto_1fr] max-sm:min-h-[calc(100dvh-57px-60px)]">
      {/* The left half of the window, edge to edge and full height. */}
      <div
        className={`relative flex flex-col justify-center gap-10 overflow-hidden bg-brand-tint py-8 pr-12 ${EDGE_L} max-lg:px-0 max-lg:py-0`}
      >
        <div className="relative grid justify-items-start">
          <SignInScene className="h-auto max-h-[48dvh] w-full max-w-[600px] max-lg:mx-auto max-lg:h-[min(24dvh,200px)] max-lg:w-auto max-lg:max-w-none" />
        </div>
        <div className="relative max-lg:hidden">
          <p className="type-h2 max-w-[13em] font-[300] tracking-[-0.03em]">
            <T en="One warm bed, one cold night at a time." hi="एक ठंडी रात, एक गर्म बिस्तर।" />
          </p>
        </div>
      </div>
      <div
        className={`flex flex-col justify-center bg-surface py-8 pl-16 ${EDGE_R} max-lg:px-6 max-lg:py-8 max-sm:justify-start max-sm:px-4 max-sm:py-6`}
      >
        <div className="w-full max-w-[520px] max-lg:mx-auto">
          <h1 className="type-h2 font-[300] tracking-[-0.03em]">
            <T en="Pick your role" hi="अपनी भूमिका चुनें" />
          </h1>
          <p className="type-body mt-2 max-w-[32em] text-text-2">
            {note ?? <T en="Ready made accounts. No sign up." hi="तैयार खाते। साइन अप नहीं।" />}
          </p>
          <div
            role="group"
            aria-label="Try a role"
            data-ready={ready}
            className="mt-8 flex flex-col border-y border-line [&>button+button]:border-t [&>button+button]:border-line"
          >
            {ROLES.map((r) => (
              <button
                key={r.user}
                type="button"
                aria-label={r.name.en}
                disabled={busy !== null}
                onClick={() => void open(r.user, r.to)}
                className={`${ROW} ${busy && busy !== r.user ? "opacity-40" : ""}`}
              >
                <Icon
                  name={r.icon}
                  size={20}
                  className="text-text-2 transition-colors group-hover:text-brand"
                />
                <span className="type-heading min-w-0 flex-1 font-[500]">
                  <W w={r.name} />
                </span>
                <span className="type-body-sm text-text-3 max-sm:hidden">
                  <W w={SHORT[r.user] ?? r.what} />
                </span>
                <span className="text-text-3 transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-text">
                  {busy === r.user ? <Spinner /> : <Arrow />}
                </span>
              </button>
            ))}
          </div>
          {failed && (
            <p role="alert" className="type-body-sm mt-4 text-text-2">
              <T
                en="Sign in did not work. The accounts may be offline. Try again in a minute."
                hi="साइन इन नहीं हुआ। खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।"
              />
            </p>
          )}
          <p className="type-body-sm mt-6 text-text-2">
            <T en="Not on a team?" hi="टीम में नहीं हैं?" />{" "}
            <Link
              href={PASSERBY.to}
              className="font-[500] text-brand underline-offset-4 hover:underline"
            >
              <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
