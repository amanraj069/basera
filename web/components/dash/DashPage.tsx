"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SHELL } from "../Page";
import { TopBar } from "../TopBar";
import { T } from "../T";
import { roleOf } from "./role";
import { RoleGate } from "../RoleGate";
import { PANEL } from "../field/Screen";

const SHORT = {
  officer: { en: "Officer", hi: "अफ़सर" },
  crew: { en: "Crew", hi: "क्रू" },
  caretaker: { en: "Caretaker", hi: "देखभालकर्ता" },
  volunteer: { en: "Volunteer", hi: "स्वयंसेवक" },
};

// The frame of a team page that is not the live screen: bar, title, content.
export function DashPage({
  title,
  sub,
  children,
}: {
  title: ReactNode;
  sub: ReactNode;
  children: ReactNode;
}) {
  const role = roleOf(usePathname());
  const page = (
    <>
      <TopBar role={role ? <T fixed en={SHORT[role].en} hi={SHORT[role].hi} /> : undefined} />
      <main
        className={`${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-5 pt-7 pb-8 max-sm:pt-5`}
      >
        <header>
          <h1 className="type-display">{title}</h1>
          <p className="type-body-sm mt-1.5 max-w-[60ch] text-text-2">{sub}</p>
        </header>
        {children}
      </main>
    </>
  );
  // Opened in a fresh tab or from another role, the page signs in with the
  // ready made account for its role first, like the live screens do.
  return role ? <RoleGate role={role}>{() => page}</RoleGate> : page;
}

// A row of headline numbers. Each carries its data tag for screen readers.
export function StatRow({
  stats,
}: {
  stats: { n: number | string; label: ReactNode; tag: string; tone?: string }[];
}) {
  return (
    <dl
      className={`${PANEL} grid divide-x divide-line max-sm:grid-cols-2 max-sm:divide-x-0 sm:grid-flow-col sm:auto-cols-fr`}
    >
      {stats.map((s, i) => (
        <div
          key={i}
          className="flex flex-col-reverse gap-1 px-5 py-4 max-sm:border-line max-sm:px-4 max-sm:py-3 max-sm:odd:border-r max-sm:[&:nth-child(n+3)]:border-t max-sm:last:odd:col-span-2 max-sm:last:odd:border-r-0"
        >
          <dt className="type-caption text-text-2">{s.label}</dt>
          <dd className="num-lg tabular-nums" style={s.tone ? { color: s.tone } : undefined}>
            {s.n}
            <span className="sr-only"> {s.tag}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
