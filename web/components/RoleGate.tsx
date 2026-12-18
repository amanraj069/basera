"use client";

import type { ReactNode } from "react";
import { useSession, type Role, type Session } from "@/lib/session";
import { Skeleton } from "./States";
import { T } from "./T";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { CONTAINER } from "./Page";
import { Mark } from "./Mark";
import { RoleGrid } from "./Roles";

const ROLE_WORDS: Record<Role, { en: string; hi: string }> = {
  officer: { en: "the night officer", hi: "रात के अफ़सर" },
  crew: { en: "a van crew", hi: "वैन क्रू" },
  caretaker: { en: "a shelter caretaker", hi: "आश्रय देखभालकर्ता" },
};

// Shows the screen only to the role it is for. Anyone else gets every
// team screen one click away, never a dead end.
export function RoleGate({ role, children }: { role: Role; children: (s: Session) => ReactNode }) {
  const { session, ready } = useSession();
  if (ready && session?.role === role) return <>{children(session)}</>;
  return (
    <>
      <SiteHeader />
      <main className={`${CONTAINER} flex justify-center pt-16`}>
        <div className="flex w-full max-w-[680px] flex-col items-center text-center">
          <Mark size={32} />
          <h1 className="type-display mt-6">
            <T en="Open a team screen" hi="टीम की स्क्रीन खोलें" />
          </h1>
          <p className="type-lead mt-4 max-w-[30em] text-text-2">
            <T
              en={`This screen is for ${ROLE_WORDS[role].en}. Pick a role to open it with a ready made account. No sign up.`}
              hi={`यह स्क्रीन ${ROLE_WORDS[role].hi} के लिए है। तैयार खाते से खोलने के लिए कोई भूमिका चुनें। साइन अप नहीं।`}
            />
          </p>
          <div className="mt-10 w-full text-left">
            {ready ? <RoleGrid /> : <Skeleton className="h-[392px] w-full rounded-panel" />}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
