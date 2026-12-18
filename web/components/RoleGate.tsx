"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSession, type Role, type Session } from "@/lib/session";
import { EmptyState, Skeleton } from "./States";
import { T } from "./T";
import { SiteHeader } from "./SiteHeader";
import { CONTAINER } from "./Page";

const ROLE_WORDS: Record<Role, { en: string; hi: string }> = {
  officer: { en: "officer", hi: "अफ़सर" },
  crew: { en: "crew", hi: "क्रू" },
  caretaker: { en: "caretaker", hi: "देखभालकर्ता" },
};

// Shows the screen only to the role it is for.
export function RoleGate({ role, children }: { role: Role; children: (s: Session) => ReactNode }) {
  const { session, ready } = useSession();
  if (!ready)
    return (
      <Outside>
        <Skeleton className="h-28 w-full" />
      </Outside>
    );
  if (!session || session.role !== role) {
    return (
      <Outside>
        <EmptyState
          action={
            <Link
              href="/about#try"
              className="type-body-sm self-start rounded-control font-[500] text-brand hover:underline"
            >
              <T en="Try a role" hi="कोई भूमिका आज़माएँ" />
            </Link>
          }
        >
          <T
            en={`This screen is for the ${ROLE_WORDS[role].en}. Sign in as the ${ROLE_WORDS[role].en} from Try a role.`}
            hi={`यह स्क्रीन ${ROLE_WORDS[role].hi} के लिए है। कोई भूमिका आज़माएँ से ${ROLE_WORDS[role].hi} के रूप में साइन इन करें।`}
          />
        </EmptyState>
      </Outside>
    );
  }
  return <>{children(session)}</>;
}

// The public header around the gate, so a signed out visitor is never stranded.
function Outside({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className={`${CONTAINER} pt-14 pb-24`}>
        <div className="flex max-w-[640px] flex-col gap-4">{children}</div>
      </main>
    </>
  );
}
