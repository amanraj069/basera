"use client";

import type { ReactNode } from "react";
import { useSession, type Role, type Session } from "@/lib/session";
import { Skeleton } from "./States";
import { T } from "./T";
import { SiteHeader } from "./SiteHeader";
import { CONTAINER } from "./Page";
import { SignInPanel } from "./SignIn";

const ROLE_WORDS: Record<Role, { en: string; hi: string }> = {
  officer: { en: "the night officer", hi: "रात के अफ़सर" },
  crew: { en: "a van crew", hi: "वैन क्रू" },
  caretaker: { en: "a shelter caretaker", hi: "आश्रय देखभालकर्ता" },
  volunteer: { en: "a Blanket Run volunteer", hi: "कंबल सेवा के स्वयंसेवक" },
};

// Shows the screen only to the role it is for. Anyone else gets every
// team screen one click away, never a dead end.
export function RoleGate({ role, children }: { role: Role; children: (s: Session) => ReactNode }) {
  const { session, ready } = useSession();
  if (ready && session?.role === role) return <>{children(session)}</>;
  return (
    <>
      <SiteHeader />
      {ready ? (
        <SignInPanel
          note={
            <T
              en={`This screen is for ${ROLE_WORDS[role].en}. Pick a role to open it with a ready made account. No sign up.`}
              hi={`यह स्क्रीन ${ROLE_WORDS[role].hi} के लिए है। तैयार खाते से खोलने के लिए कोई भूमिका चुनें। साइन अप नहीं।`}
            />
          }
        />
      ) : (
        <main className={`${CONTAINER} py-10`}>
          <Skeleton className="h-[560px] w-full rounded-[24px]" />
        </main>
      )}
    </>
  );
}
