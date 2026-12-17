"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSession, type Role, type Session } from "@/lib/session";
import { EmptyState, Skeleton } from "./States";

// Shows the screen only to the role it is for.
export function RoleGate({ role, children }: { role: Role; children: (s: Session) => ReactNode }) {
  const { session, ready } = useSession();
  if (!ready) return <Skeleton className="h-40 w-full" />;
  if (!session || session.role !== role) {
    return (
      <EmptyState
        action={
          <Link
            href="/about#try"
            className="type-body-sm self-start rounded-control text-text underline underline-offset-4"
          >
            Try a role
          </Link>
        }
      >
        This screen is for the {role}. Sign in as the {role} from Try a role.
      </EmptyState>
    );
  }
  return <>{children(session)}</>;
}
