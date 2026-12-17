"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { ErrorState } from "@/components/States";
import { signInAs, signOut, useSession } from "@/lib/session";

const ROLES = [
  { id: "officer", user: "officer1", label: "Officer", to: "/control" },
  { id: "crew", user: "crew1", label: "Crew", to: "/crew" },
  { id: "caretaker", user: "caretaker1", label: "Caretaker", to: "/shelter" },
  { id: "public", user: null, label: "Public", to: "/" },
] as const;

export default function AboutPage() {
  const router = useRouter();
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
      <TopBar />
      <main className="mx-auto flex max-w-[560px] flex-col gap-8 px-4 pt-14 pb-20">
        <h1 className="type-display">How Basera works</h1>
        <p>
          Basera gets people sleeping outside on cold Delhi nights into a free shelter bed. It
          counts someone as sheltered only when the shelter&apos;s caretaker confirms the bed.
        </p>
        <section id="try" aria-labelledby="try-label" className="flex flex-col gap-3">
          <h2 id="try-label" className="type-heading">
            Try a role
          </h2>
          <p className="type-body-sm text-text-2">
            Each role signs in as a seeded demo account. Nothing to type.
          </p>
          <div
            role="group"
            aria-label="Try a role"
            data-ready={ready ? "true" : undefined}
            className="grid grid-cols-4 overflow-hidden rounded-control border border-line-strong"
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
                  className={`type-body-sm min-h-11 border-r border-line-strong px-2 font-[500] last:border-r-0 ${
                    on ? "bg-text text-bg" : "bg-surface text-text hover:bg-surface-sunken"
                  }`}
                >
                  {busy === r.id ? "Signing in" : r.label}
                </button>
              );
            })}
          </div>
          {session && (
            <p className="type-body-sm text-text-2">
              Signed in as <span className="font-mono">{session.user}</span>.
            </p>
          )}
          {err && (
            <ErrorState>
              Sign in did not work. The demo accounts may be offline. Try again in a minute.
            </ErrorState>
          )}
        </section>
      </main>
    </>
  );
}
