"use client";

import { useEffect, useState, type ReactNode } from "react";
import { signInAs, useSession, type Role, type Session } from "@/lib/session";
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

// The ready made account for each role.
const ACCOUNT: Record<Role, string> = {
  officer: "officer1",
  crew: "crew1",
  caretaker: "caretaker1",
  volunteer: "volunteer1",
};

// Shows the screen only to the role it is for. A visitor who follows a link
// here, such as Carry a bundle, is signed in with that role's ready made
// account, so there is no extra step. If that fails they get every team
// screen one click away, never a dead end.
export function RoleGate({ role, children }: { role: Role; children: (s: Session) => ReactNode }) {
  const { session, ready } = useSession();
  const [failed, setFailed] = useState(false);
  const wrong = ready && session?.role !== role;
  useEffect(() => {
    if (!wrong || failed) return;
    let live = true;
    signInAs(ACCOUNT[role]).catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [wrong, failed, role]);
  if (ready && session?.role === role) return <>{children(session)}</>;
  return (
    <>
      <SiteHeader />
      {failed ? (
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
