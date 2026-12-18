"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ROLES, PASSERBY, useRoleOpener } from "./Roles";
import { IconTile } from "./icons/Icon";
import { Arrow } from "./Arrow";
import { Spinner } from "./Buttons";
import { Mark } from "./Mark";
import { Snowflake } from "./Snowflake";
import { T, W } from "./T";
import { CONTAINER } from "./Page";
import { ColdNight } from "./home/ColdNight";

const ROW =
  "group flex w-full items-center gap-4 rounded-panel bg-surface p-4 text-left shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs)] transition-[box-shadow,transform,opacity] duration-150 hover:shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)] active:scale-[0.99]";

// The sign in screen: the drawing on the left, the ready made accounts on
// the right. Nothing to type.
export function SignInPanel({ note }: { note?: ReactNode }) {
  const { open, busy, failed } = useRoleOpener();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className={`${CONTAINER} py-10 max-sm:py-6`}>
      <div className="grid min-h-[560px] grid-cols-2 overflow-hidden rounded-[24px] bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-md)] max-lg:grid-cols-1">
        <div className="relative flex flex-col justify-between bg-brand-tint p-10 max-lg:hidden">
          <div className="flex items-center gap-2.5">
            <Mark size={26} />
            <span className="font-display text-[20px] font-[600] tracking-[-0.03em]">basera</span>
          </div>
          <ColdNight className="mx-auto w-full max-w-[400px]" />
          <div>
            <p className="type-title max-w-[14em]">
              <T en="One warm bed, one cold night at a time." hi="एक ठंडी रात, एक गर्म बिस्तर।" />
            </p>
            <ul className="mt-4 flex flex-col gap-2">
              {[
                {
                  en: "Ready made accounts, nothing to type",
                  hi: "तैयार खाते, कुछ लिखना नहीं",
                },
                {
                  en: "Every team screen runs on a simulated night",
                  hi: "हर टीम स्क्रीन एक नकली रात पर चलती है",
                },
              ].map((w) => (
                <li key={w.en} className="type-body-sm flex items-center gap-2.5 text-text-2">
                  <span className="text-brand">
                    <Snowflake size={16} />
                  </span>
                  <W w={w} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-col justify-center bg-surface-sunken/50 p-10 max-sm:p-5">
          <p className="type-label text-text-3">
            <T en="Team sign in" hi="टीम साइन इन" />
          </p>
          <h1 className="type-h2 mt-2 font-[300] tracking-[-0.03em]">
            <T en="Pick your role" hi="अपनी भूमिका चुनें" />
          </h1>
          <p className="type-body mt-3 max-w-[32em] text-text-2">
            {note ?? (
              <T
                en="Each role opens its own screen with a ready made account. No sign up."
                hi="हर भूमिका अपनी स्क्रीन तैयार खाते से खोलती है। साइन अप नहीं।"
              />
            )}
          </p>
          <div
            role="group"
            aria-label="Try a role"
            data-ready={ready}
            className="mt-7 flex flex-col gap-3"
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
                <IconTile name={r.icon} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="type-heading">
                    <W w={r.name} />
                  </span>
                  <span className="type-body-sm text-text-2">
                    <W w={r.what} />
                  </span>
                </span>
                <span className="text-text-3 transition-colors group-hover:text-text">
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
